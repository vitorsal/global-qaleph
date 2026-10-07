/* ======================================================================
   abertura.js: a abertura pública de uma rede, em /{rede}.

   É a página de divulgação da rede, à moda de pos-ufg.com/gaia: o globo com
   as logos da rede, o mapa das instituições, os valores por tema e o Comitê
   Gestor, para quem ainda NÃO entrou. O botão Entrar leva ao sistema, e o
   menu lateral só existe lá dentro.

   DE ONDE VEM O DADO. As subcoleções da rede exigem vínculo para serem lidas,
   e esta página é anônima. Então ela lê UM documento, `publico/resumo`, numa
   coleção de leitura aberta (firestore.rules, match /publico), com tudo
   pré-agregado: instituições, PPGs com nota, orçamento por ano e rubrica.
   Uma leitura por visita, e cada visita de uma página pública é anônima e
   cobrada.

   A MARCAÇÃO É A DA PÁGINA DE DIVULGAÇÃO. As classes (`cg-kpi-card`,
   `comite-row`, `tema-card`, `cg-notas-mini`, `map-label-name`…) são as de
   `capes-global.css`, que veio junto com o sistema e já estilizava aquela
   página. Reproduzir a marcação em vez de inventar outra é o que faz a
   identidade ser a mesma, e não parecida.

   SEM d3: o mapa é `/redes/assets/mapa-brasil.js`, o mesmo do painel.

   Em `/` (a raiz do domínio, sem rede) este arquivo não faz nada: a abertura
   do PRODUTO é outra, e já está em /redes/index.html.
   ====================================================================== */
(function () {
  'use strict';

  const REDE = window.CGT_ROTAS ? window.CGT_ROTAS.rede() : null;
  if (!REDE) return;

  const raiz = document.getElementById('abertura');
  if (!raiz) return;

  /** As cores de nota da página de divulgação, nota por nota. */
  const NOTA_COR = {
    '7':    { bg: '#1B5E20', text: '#fff' },
    '6':    { bg: '#2E7D32', text: '#fff' },
    '5':    { bg: '#5DCAA5', text: '#1a1a1a' },
    '4':    { bg: '#EF9F27', text: '#1a1a1a' },
    '3':    { bg: '#F0997B', text: '#1a1a1a' },
    'A':    { bg: '#85B7EB', text: '#1a1a1a' },
    '4/SD': { bg: '#B4B2A9', text: '#1a1a1a' },
  };
  const ORDEM_NOTAS = ['7', '6', '5', '4', '4/SD', '3', 'A'];

  const RUBRICA_NOME = {
    missoes_trabalho: 'Missões',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const COR_RUBRICA = {
    missoes_trabalho: '#2E7D32',
    acoes_institucionais: '#CCB87A',
    manutencao_projetos: '#8D6E63',
    bolsas: '#1976D2',
  };

  /* ---------- Utilitários ---------- */

  function el(id) { return document.getElementById(id); }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function fmtMoeda(v) {
    return 'R$ ' + num(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtCompacto(v) {
    const n = num(v);
    if (n >= 1e6) return 'R$ ' + (n / 1e6).toFixed(2).replace('.', ',') + ' mi';
    if (n >= 1e3) return 'R$ ' + (n / 1e3).toFixed(0) + ' mil';
    return fmtMoeda(n);
  }

  /**
   * O tema é SÓ a classe `darkmode` no <html> (theme.js). Não se consulta
   * `prefers-color-scheme`: quem tem o sistema operacional escuro e o site
   * claro receberia as cores do tema errado em tudo o que é pintado por JS.
   */
  function escuro() {
    return document.documentElement.classList.contains('darkmode');
  }

  function corNota(n) {
    return NOTA_COR[String(n)] || { bg: '#999', text: '#fff' };
  }

  function linhaRubrica(lista, nome) {
    return (lista || []).find(function (r) { return r && r.rubrica === nome; }) || null;
  }

  /* ---------- O documento público ---------- */

  /**
   * Uma leitura só. Na prévia local o documento vem injetado em
   * `window.CGT_ABERTURA_PREVIA` e nada vai ao Firestore.
   */
  async function lerResumo() {
    if (window.CGT_ABERTURA_PREVIA) return window.CGT_ABERTURA_PREVIA;
    const { db } = await import('/assets/js/firebase-config.js');
    const { doc, getDoc } =
      await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
    const snap = await getDoc(doc(db, 'redes', REDE, 'publico', 'resumo'));
    return snap.exists() ? snap.data() : null;
  }

  /* ============================================================
   * 1. Mapa das instituições, com as notas CAPES e a legenda
   * ============================================================ */

  /**
   * O ESTILO do mapa é um objeto trocável: cada função devolve o pedaço de
   * SVG de um elemento (estado, país, malha, marca, rótulo). `padrao` é o
   * desenho escolhido pelo cliente em 02/10/2026 entre três propostas julgadas
   * por cinco lentes (hierarquia, acessibilidade, coerência, celular,
   * engenharia): a coordenadora como centro de onde partem raios tracejados
   * na cor da rede, pontilhado entre as parceiras, número de PPGs dentro de
   * cada disco, cartões de rótulo, contorno fino do país.
   *
   * Outros estilos entram por `window.CGT_ABERTURA_ESTILOS_EXTRA` (é como a
   * prévia local compara propostas lado a lado) e o escolhido vem de
   * `?estilo=` ou de `window.CGT_ABERTURA_ESTILO`. Em produção vale
   * ESTILO_PRODUCAO: `integrado`, o `padrao` com o fundo solto na página
   * (aprovado em 03/10/2026); `?estilo=padrao` devolve a caixa retangular.
   *
   * COR DE TEMA NUNCA EM LINHA. O que depende do tema claro/escuro (fundo dos
   * estados, casco dos raios, borda dos discos, cartões, verde dos raios) é
   * CSS por token em abertura.css; o JS só escreve em linha a cor de cada
   * instituição. Assim trocar o tema com a página aberta repinta o mapa sem
   * desenhar de novo.
   *
   * O contexto (`ctx`) que todas recebem: { L, A, escuro, pontos, corDe,
   * coord (a instituição coordenadora, ou null), maxPpg, primaria, pais (o
   * `d` do contorno do Brasil), centroUf, porUf, compacto }.
   *
   * Ganchos opcionais: `raio(ppgs, maxPpg)` (o raio da marca), `largura(p,
   * detalhe, ctx)` (a largura estimada do rótulo, para o desvio de colisão),
   * `rotuloFundo` ({ pad, rx, classe, filtro, acento, ponto, guia }: um fundo
   * medido no DOM depois de inserir, ver fundosDosRotulos) e `depois()`.
   */
  function f1(n) { return Number(n).toFixed(1); }
  function idSeguro(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
  function hexRgb(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim());
    if (!m) return null;
    return [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16); });
  }
  /** Preto ou branco, o que contrasta melhor sobre a cor dada. */
  function textoSobre(cor) {
    const c = hexRgb(cor);
    if (!c) return '#ffffff';
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.55 ? '#1a1a1a' : '#ffffff';
  }
  function linhaSvg(cls, a, b, extra) {
    return '<line class="' + cls + '" x1="' + f1(a.x) + '" y1="' + f1(a.y) + '" x2="' + f1(b.x) + '" y2="' + f1(b.y) + '"' + (extra || '') + '></line>';
  }
  /** O grupo de um rótulo, com o que fundosDosRotulos precisa saber dele. */
  function grupoRotulo(p, posto, cls) {
    return '<g class="map-label ' + cls + '" data-cor="' + p.cor + '" data-anc="' + posto.anc + '" data-dx="' + f1(posto.dx)
      + '" data-dy="' + f1(posto.dy) + '" data-rr="' + f1(p.rr) + '" transform="translate(' + f1(p.x + posto.dx) + ',' + f1(p.y + posto.dy) + ')">';
  }

  /**
   * A base do mapa: um relevo sombreado real (Natural Earth II, domínio
   * público) reprojetado para a projeção do mapa, vendorado em 2x. Ver
   * public/redes/painel/data/FONTES.md. A rede pode trocar por `mapa_base`
   * no resumo público; sem a imagem, o vetor continua inteiro.
   */
  const BASE_RASTER = '/redes/painel/data/base-suave.jpg';

  /** Meridianos e paralelos a cada 10 graus, finos, sem rótulo. */
  function graticula(ctx) {
    let g = '';
    for (let lon = -90; lon <= -20; lon += 10) {
      const x = ctx.proj(lon, 0)[0];
      if (x > 2 && x < ctx.L - 2) g += '<line class="ab-grat" x1="' + f1(x) + '" y1="0" x2="' + f1(x) + '" y2="' + ctx.A + '"></line>';
    }
    for (let lat = -40; lat <= 20; lat += 10) {
      const y = ctx.proj(0, lat)[1];
      if (y > 2 && y < ctx.A - 2) g += '<line class="ab-grat" x1="0" y1="' + f1(y) + '" x2="' + ctx.L + '" y2="' + f1(y) + '"></line>';
    }
    return g;
  }

  const ESTILOS = {
    padrao: {
      classe: 'estilo-padrao',
      // Área proporcional ao número de PPGs (raiz), e não o raio: é a leitura
      // honesta, e deixa as parceiras legíveis ao lado da coordenadora.
      raio: function (ppgs, maxPpg) { return 7 + Math.sqrt(ppgs / maxPpg) * 15; },
      largura: function (p, detalhe, ctx) {
        const pad = 10, ponto = 13;
        if (ctx && ctx.compacto) return pad * 2 + ponto + String(p.sigla).length * 11;
        return pad * 2 + ponto + Math.max(String(p.sigla).length * 7.8, detalhe.length * 5.9);
      },
      defs: function (ctx) {
        const h = ctx.coord;
        let d = '<filter id="ab-sombra-cartao" x="-12%" y="-25%" width="124%" height="160%" color-interpolation-filters="sRGB">'
          + '<feDropShadow dx="0" dy="1" stdDeviation="1.6" flood-color="#1a1a1a" flood-opacity="0.16"></feDropShadow></filter>'
          // A máscara de foco: o véu cobre tudo fora do contorno do Brasil.
          + '<mask id="ab-foco"><rect x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" fill="white"></rect>'
          + (ctx.pais ? '<path d="' + ctx.pais + '" fill="black"></path>' : '') + '</mask>';
        if (!h) return d;
        // Um gradiente por raio: corpo na cor da rede (os `stop` com classe
        // leem o verde do CSS, que muda com o tema) e a ponta na cor de quem
        // recebe. `userSpaceOnUse` com as coordenadas da própria linha: sem
        // isso um raio quase vertical tem caixa de largura zero e some.
        ctx.pontos.forEach(function (p) {
          if (p === h) return;
          d += '<linearGradient id="ab-grad-' + idSeguro(p.sigla) + '" gradientUnits="userSpaceOnUse" x1="' + f1(h.x) + '" y1="' + f1(h.y) + '" x2="' + f1(p.x) + '" y2="' + f1(p.y) + '">'
            + '<stop class="ab-grad-rede" offset="0"></stop><stop class="ab-grad-rede" offset="0.65"></stop>'
            + '<stop offset="1" stop-color="' + p.cor + '"></stop></linearGradient>';
        });
        return d;
      },
      // O que vai por baixo dos estados: a imagem do relevo, um véu geral
      // (só no tema escuro), o véu de foco fora do Brasil e as coordenadas.
      fundo: function (ctx) {
        return '<image class="ab-base" href="' + esc(ctx.baseRaster) + '" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" preserveAspectRatio="none"></image>'
          + '<rect class="ab-veu" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '"></rect>'
          + '<rect class="ab-foco" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '" mask="url(#ab-foco)"></rect>'
          + graticula(ctx);
      },
      pais: function (ctx) {
        return ctx.pais ? '<path class="ab-pais" d="' + ctx.pais + '"></path>' : '';
      },
      // Só a cor da instituição vai em linha; o resto é CSS (.estado, .estado-rede).
      estado: function (cor) {
        return cor ? { fill: cor, stroke: cor } : {};
      },
      malha: function (ctx) {
        const h = ctx.coord, P = ctx.pontos;
        let elos = '', raios = '';
        // Pontos redondos entre as parceiras; sem coordenadora declarada, a
        // rede é só essa malha, entre todas.
        for (let i = 0; i < P.length; i++) {
          for (let j = i + 1; j < P.length; j++) {
            if (h && (P[i] === h || P[j] === h)) continue;
            elos += linhaSvg('ab-elo', P[i], P[j]);
          }
        }
        if (h) {
          P.forEach(function (p) {
            if (p === h) return;
            // O raio nasce fora do halo da coordenadora e morre na borda do
            // disco da parceira: casco na cor do fundo e traço por cima, em
            // fase, para atravessar limpo as bordas coloridas dos estados.
            const dx = p.x - h.x, dy = p.y - h.y, c = Math.hypot(dx, dy) || 1, ux = dx / c, uy = dy / c;
            const a = { x: h.x + ux * (h.rr + 7), y: h.y + uy * (h.rr + 7) };
            const b = { x: p.x - ux * (p.rr + 2), y: p.y - uy * (p.rr + 2) };
            raios += linhaSvg('ab-raio-base', a, b) + linhaSvg('ab-raio', a, b, ' stroke="url(#ab-grad-' + idSeguro(p.sigla) + ')"');
          });
        }
        return '<g class="ab-elos">' + elos + '</g><g class="ab-raios">' + raios + '</g>';
      },
      marca: function (p, rr, ctx) {
        const X = f1(p.x), Y = f1(p.y), coord = p === ctx.coord;
        const corpo = ctx.compacto ? (coord ? 20 : 17) : (coord ? 14 : 12);
        return '<g class="ab-inst' + (coord ? ' ab-inst-coord' : '') + '">'
          + '<circle class="ab-halo" cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 7) + '" fill="' + p.cor + '"></circle>'
          + (coord ? '<circle class="ab-anel" cx="' + X + '" cy="' + Y + '" r="' + f1(rr + 4.5) + '"></circle>' : '')
          + '<circle class="ab-disco" cx="' + X + '" cy="' + Y + '" r="' + f1(rr) + '" fill="' + p.cor + '"></circle>'
          + '<text class="ab-numero" x="' + X + '" y="' + Y + '" fill="' + textoSobre(p.cor) + '" font-size="' + corpo + '">' + esc(p.ppgs) + '</text>'
          + '</g>';
      },
      rotulo: function (p, posto, detalhe, ctx) {
        // No celular só a sigla, maior: o número já está no disco e a cidade
        // não cabe mesmo. Em tela larga, sigla e detalhe.
        if (ctx.compacto) {
          return grupoRotulo(p, posto, 'ab-cartao ab-cartao-compacto')
            + '<text class="map-label-name" y="4" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
            + '</g>';
        }
        return grupoRotulo(p, posto, 'ab-cartao')
          + '<text class="map-label-name" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
          + '<text class="map-label-detail" y="14" text-anchor="' + posto.anc + '">' + esc(detalhe) + '</text>'
          + '</g>';
      },
      rotuloFundo: { pad: [10, 6], rx: 6, classe: 'ab-cartao-bg', filtro: 'url(#ab-sombra-cartao)', ponto: { r: 3.5 } },
      legendaItem: function (i) {
        // Curto, para seis chips caberem numa linha: a sigla e o número. A
        // coordenadora se marca pelo peso e pelo sufixo, não por borda
        // colorida (chip com borda parecia filtro clicável).
        const coord = i.papel === 'coordenadora', n = num(i.ppgs);
        return '<span class="leg-item' + (coord ? ' leg-item-coord' : '') + '" title="' + esc(i.nome || i.sigla) + ': ' + n + ' PPG' + (n === 1 ? '' : 's') + '">'
          + '<span class="leg-dot" style="background:' + esc(i.cor) + '"></span>'
          + esc(i.sigla) + '<span class="leg-n">' + n + '</span>'
          + (coord ? '<span class="leg-tag">coord.</span>' : '') + '</span>';
      },
    },
    /**
     * O estilo de produção desde 03/10/2026 (testado a pedido e aprovado no
     * mesmo dia): o mapa solto na página, sem a caixa do relevo. É o
     * `padrao` inteiro; só o FUNDO (relevo, véus, coordenadas)
     * passa por uma máscara de borda suave: um retângulo branco desfocado,
     * que vai a transparente nos últimos ~36 unidades do viewBox, unido ao
     * contorno do Brasil, que fica inteiro. Assim o oceano e os vizinhos se
     * dissolvem no papel da página e o país continua nítido até a costa,
     * mesmo onde encosta na borda (o Rio Grande do Sul fica a uns 12 px do
     * fim). Estados, raios, marcas e rótulos ficam fora da máscara.
     * `?estilo=padrao` mostra a versão com a caixa, para comparar.
     */
    integrado: {
      classe: 'estilo-integrado',
      defs: function (ctx) {
        const M = 36;
        return ESTILOS.padrao.defs(ctx)
          + '<filter id="ab-borda-suave-blur" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="' + f1(M / 2) + '"></feGaussianBlur></filter>'
          + '<mask id="ab-borda-suave" maskUnits="userSpaceOnUse" x="0" y="0" width="' + ctx.L + '" height="' + ctx.A + '">'
          + '<rect x="' + M + '" y="' + M + '" width="' + (ctx.L - 2 * M) + '" height="' + (ctx.A - 2 * M) + '" rx="' + M + '" fill="white" filter="url(#ab-borda-suave-blur)"></rect>'
          + (ctx.pais ? '<path d="' + ctx.pais + '" fill="white"></path>' : '')
          + '</mask>';
      },
      fundo: function (ctx) {
        return '<g class="ab-fundo-solto" mask="url(#ab-borda-suave)">' + ESTILOS.padrao.fundo(ctx) + '</g>';
      },
    },
  };
  Object.assign(ESTILOS, window.CGT_ABERTURA_ESTILOS_EXTRA || {});
  window.CGT_ABERTURA_ESTILOS = ESTILOS;

  /** O estilo que vale sem `?estilo=`: o `padrao` solto na página. */
  const ESTILO_PRODUCAO = 'integrado';

  function estiloEscolhido() {
    let nome = null;
    try { nome = new URLSearchParams(window.location.search).get('estilo'); } catch (_) { /* sem URL */ }
    nome = nome || window.CGT_ABERTURA_ESTILO || ESTILO_PRODUCAO;
    return Object.assign({ nome: nome }, ESTILOS.padrao, ESTILOS[nome] || {});
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, String(attrs[k])); });
    return n;
  }

  /**
   * Fundo atrás de cada rótulo, medido no DOM: a largura do texto só se sabe
   * depois de inserido. O grupo do rótulo traz `data-cor`, `data-anc`,
   * `data-dx`, `data-dy` e `data-rr` (postos pelo estilo), e `spec` diz:
   *   pad [x, y], rx, classe (do rect), filtro (atributo filter do rect),
   *   acento (barra fina da cor da instituição na borda voltada à marca),
   *   ponto ({ r }: bolinha da cor antes do texto), guia (linha da marca ao
   *   rótulo quando ele foi empurrado, |dy| > 20).
   */
  function fundosDosRotulos(svgEl_, spec) {
    if (!svgEl_ || !spec) return;
    svgEl_.querySelectorAll('g.map-label').forEach(function (g) {
      const textos = g.querySelectorAll('text');
      if (!textos.length) return;
      const anc = g.getAttribute('data-anc') || textos[0].getAttribute('text-anchor') || 'start';
      const cor = g.getAttribute('data-cor') || '#999';
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      textos.forEach(function (t) {
        const b = t.getBBox();
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
        x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      });
      const px = spec.pad[0], py = spec.pad[1];
      let desloca = 0;
      if (spec.ponto) {
        desloca = spec.ponto.r * 2 + 6;
        textos.forEach(function (t) {
          const x = parseFloat(t.getAttribute('x') || '0');
          t.setAttribute('x', (x + (anc === 'end' ? -desloca : desloca)).toFixed(1));
        });
        if (anc === 'end') { x0 -= desloca; x1 -= desloca; } else { x0 += desloca; x1 += desloca; }
      }
      const rx0 = x0 - px - (anc === 'end' ? 0 : desloca);
      const rw = (x1 - x0) + px * 2 + desloca;
      const rect = svgEl('rect', {
        'class': spec.classe || 'map-label-bg', x: rx0.toFixed(1), y: (y0 - py).toFixed(1),
        width: rw.toFixed(1), height: (y1 - y0 + py * 2).toFixed(1), rx: spec.rx == null ? 4 : spec.rx,
        filter: spec.filtro || null,
      });
      g.insertBefore(rect, g.firstChild);
      if (spec.ponto) {
        g.appendChild(svgEl('circle', {
          'class': 'map-label-ponto', fill: cor, r: spec.ponto.r,
          cx: (anc === 'end' ? rx0 + rw - px - spec.ponto.r : rx0 + px + spec.ponto.r).toFixed(1),
          cy: ((y0 + y1) / 2).toFixed(1),
        }));
      }
      if (spec.acento) {
        g.appendChild(svgEl('rect', {
          'class': 'map-label-acento', fill: cor, width: 2.5, rx: 1.25,
          x: (anc === 'end' ? rx0 + rw - 2.5 : rx0).toFixed(1), y: (y0 - py).toFixed(1),
          height: (y1 - y0 + py * 2).toFixed(1),
        }));
      }
      if (spec.guia) {
        const dx = parseFloat(g.getAttribute('data-dx') || '0');
        const dy = parseFloat(g.getAttribute('data-dy') || '0');
        const rr = parseFloat(g.getAttribute('data-rr') || '0');
        if (Math.abs(dy) > 20) {
          // Da borda do anel ao meio da borda do rótulo mais próxima.
          const ex = anc === 'end' ? rx0 + rw : rx0, ey = (y0 + y1) / 2;
          const mx = -dx, my = -dy;
          const vx = ex - mx, vy = ey - my, c = Math.hypot(vx, vy) || 1;
          const linha = svgEl('line', {
            'class': 'map-label-guia', stroke: cor,
            x1: (mx + (vx / c) * (rr + 4)).toFixed(1), y1: (my + (vy / c) * (rr + 4)).toFixed(1),
            x2: ex.toFixed(1), y2: ey.toFixed(1),
          });
          g.insertBefore(linha, rect);
        }
      }
    });
  }

  /**
   * A legenda em logos: a coordenadora sozinha, com o rótulo "Coordenadora",
   * e as demais juntas, "Associadas". Todas na mesma caixa e proporção (as
   * imagens já vêm padronizadas em 2:1); a sigla fica no `alt` e o nome no
   * `title`. Um fio na cor da instituição liga a logo à cor que ela tem no
   * mapa.
   */
  function legendaLogos(insts) {
    function logo(i) {
      const figura = '<figure class="leg-logo" style="border-bottom-color:' + esc(i.cor) + '" title="' + esc(i.nome || i.sigla) + '">'
        + '<img src="' + esc(i.logo) + '" alt="' + esc(i.sigla) + '" loading="lazy" decoding="async"></figure>';
      // Com o portal oficial no cadastro, a logo é um link para ele (nova aba).
      const site = String(i.site || '');
      if (!/^https?:\/\//i.test(site)) return figura;
      return '<a class="leg-logo-link" href="' + esc(site) + '" target="_blank" rel="noopener"'
        + ' aria-label="' + esc((i.nome || i.sigla) + ': abrir o site oficial em nova aba') + '">' + figura + '</a>';
    }
    const coord = insts.filter(function (i) { return i.papel === 'coordenadora'; });
    const assoc = insts.filter(function (i) { return i.papel !== 'coordenadora'; });
    let html = '';
    if (coord.length) {
      html += '<div class="leg-grupo leg-grupo-coord"><span class="leg-grupo-rotulo">' + (coord.length === 1 ? 'Coordenadora' : 'Coordenadoras') + '</span>'
        + '<div class="leg-logos">' + coord.map(logo).join('') + '</div></div>';
    }
    if (assoc.length) {
      html += '<div class="leg-grupo leg-grupo-assoc"><span class="leg-grupo-rotulo">' + (assoc.length === 1 ? 'Associada' : 'Associadas') + '</span>'
        + '<div class="leg-logos">' + assoc.map(logo).join('') + '</div></div>';
    }
    return html;
  }

  async function renderMapa(r) {
    const container = el('mapa-container');
    if (!container || !window.CGT_MAPA_BRASIL) return;
    const insts = (r.ies || []).filter(function (i) { return i && i.sigla; });
    if (!insts.length) return;

    // As mesmas medidas da página de divulgação: 700 x 580, Mercator centrado
    // em [-52, -15] com escala 750.
    const L = 700, A = 580;
    const mapa = await window.CGT_MAPA_BRASIL.preparar({ largura: L, altura: A, centro: [-52, -15], escala: 750 });
    // Os rótulos são medidos no DOM (getBBox): se a fonte da página chegar
    // depois, a medida sai da fonte de reserva e o fundo fica curto.
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (_) { /* segue */ }
    const estilo = estiloEscolhido();
    const escuroAgora = escuro();
    // Num contêiner estreito (celular) o viewBox encolhe à metade: o estilo
    // pode desenhar menos texto e números maiores.
    const compacto = container.clientWidth > 0 && container.clientWidth < 520;

    const porUf = {};
    insts.forEach(function (i) {
      const uf = String(i.uf || '').toUpperCase();
      if (uf) (porUf[uf] = porUf[uf] || []).push(i);
    });
    const centroUf = {};
    mapa.estados.forEach(function (e) { if (e.uf && e.centro) centroUf[e.uf] = e.centro; });

    const maxPpg = Math.max.apply(null, insts.map(function (i) { return num(i.ppgs); }).concat([1]));
    const pontos = insts.map(function (i) {
      const uf = String(i.uf || '').toUpperCase();
      const base = centroUf[uf];
      if (!base) return null;
      const irmas = porUf[uf] || [];
      const k = irmas.indexOf(i);
      const ang = (k / Math.max(1, irmas.length)) * Math.PI * 2;
      const raio = irmas.length > 1 ? 30 : 0;
      return Object.assign({}, i, {
        x: base[0] + Math.cos(ang) * raio,
        y: base[1] + Math.sin(ang) * raio,
        rr: estilo.raio(num(i.ppgs), maxPpg),
      });
    }).filter(Boolean);

    const corDe = {};
    insts.forEach(function (i) { corDe[i.sigla] = i.cor; });
    const coord = pontos.find(function (p) { return p.papel === 'coordenadora'; }) || null;
    const ctx = {
      L: L, A: A, escuro: escuroAgora, pontos: pontos, corDe: corDe, coord: coord,
      maxPpg: maxPpg, primaria: String(r.cor_primaria || '#2E7D32'), pais: mapa.pais || '',
      centroUf: centroUf, porUf: porUf, compacto: compacto,
      // Para quem desenha fundo (vizinhos, coordenadas): a mesma projeção.
      proj: mapa.proj, caminho: window.CGT_MAPA_BRASIL.caminho,
      baseRaster: String(r.mapa_base || BASE_RASTER),
    };
    // Um estilo pode precisar de dado que ainda não está aqui (os países
    // vizinhos, por exemplo): ele o busca antes de desenhar.
    if (typeof estilo.preparar === 'function') {
      try { await estilo.preparar(ctx); } catch (e) { console.warn('[CGT] estilo do mapa, preparar:', e); }
    }

    const estados = mapa.estados.map(function (e) {
      const minhas = e.uf ? porUf[e.uf] : null;
      const cor = minhas && minhas.length ? minhas[0].cor : null;
      const t = estilo.estado(cor, ctx, e);
      // Só o que o estilo devolveu vai em linha; o resto é CSS por classe.
      // A cor da instituição vai como `style` em linha, e não só como
      // atributo: atributo de apresentação perde para qualquer regra CSS de
      // `fill`, e a regra do estado comum (`.estado { fill }`) apagava a cor.
      const emLinha = (t.fill || t.stroke)
        ? ' style="' + (t.fill ? 'fill:' + t.fill + ';' : '') + (t.stroke ? 'stroke:' + t.stroke + ';' : '') + '"'
        : '';
      return '<path class="estado' + (cor ? ' estado-rede' : '') + '" d="' + e.d + '"' + emLinha
        + (t.fill ? ' fill="' + t.fill + '"' : '') + (t.stroke ? ' stroke="' + t.stroke + '"' : '')
        + (t.width != null ? ' stroke-width="' + t.width + '"' : '') + (t.extra || '') + '></path>';
    }).join('');

    // Rótulos que desviam uns dos outros (ver painel-visuais.js, de onde a
    // conta veio): sem isto UFG e IF Goiano, as duas em Goiás, se montam.
    const caixas = pontos.map(function (p) {
      const rc = p.rr + 4;
      return { x: p.x - rc, y: p.y - rc, w: rc * 2, h: rc * 2 };
    });
    function encosta(a) {
      return caixas.some(function (b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      });
    }

    let marcas = '', rotulos = '';
    pontos.forEach(function (p) {
      const rr = p.rr;
      const detalhe = num(p.ppgs) + ' PPGs · ' + (p.municipio ? p.municipio + (p.uf ? ', ' + p.uf : '') : (p.uf || ''));
      const larg = estilo.largura(p, detalhe, ctx);
      // Rótulo com fundo precisa de mais respiro: o cartão encostava na marca.
      const vao = rr + (estilo.rotuloFundo ? 12 : 10);
      const candidatos = [];
      [-5, -30, 25, -55, 50].forEach(function (dy) {
        candidatos.push({ anc: 'start', dx: vao, dy: dy });
        candidatos.push({ anc: 'end', dx: -vao, dy: dy });
      });
      let posto = candidatos[0];
      for (let i = 0; i < candidatos.length; i++) {
        const c = candidatos[i];
        const x0 = c.anc === 'end' ? p.x + c.dx - larg : p.x + c.dx;
        const caixa = { x: x0, y: p.y + c.dy - 14, w: larg, h: 32 };
        if (caixa.x < 2 || caixa.x + caixa.w > L - 2) continue;
        if (!encosta(caixa)) { posto = c; caixas.push(caixa); break; }
        if (i === candidatos.length - 1) caixas.push(caixa);
      }
      marcas += estilo.marca(p, rr, ctx);
      rotulos += estilo.rotulo(p, posto, detalhe, ctx);
    });

    const descricao = 'Mapa do Brasil com ' + pontos.length + ' instituições da Rede: '
      + pontos.map(function (p) { return p.sigla + ', ' + num(p.ppgs) + ' PPGs'; }).join('; ') + '.';

    const defs = estilo.defs(ctx);
    const svg = '<svg class="cg-mapa-svg ' + esc(estilo.classe || '') + '" viewBox="0 0 ' + L + ' ' + A
      + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(descricao) + '">'
      + (defs ? '<defs>' + defs + '</defs>' : '')
      + '<g class="mapa-fundo">' + (typeof estilo.fundo === 'function' ? estilo.fundo(ctx) : '') + '</g>'
      + '<g class="mapa-estados">' + estados + '</g>'
      + '<g class="mapa-pais">' + estilo.pais(ctx) + '</g>'
      + '<g class="mapa-malha">' + estilo.malha(ctx) + '</g>'
      + '<g class="mapa-marcas">' + marcas + '</g>'
      + '<g class="mapa-rotulos">' + rotulos + '</g>'
      + '</svg>';
    // O SVG entra ANTES do bloco das notas, que é absoluto por cima dele.
    container.insertAdjacentHTML('afterbegin', svg);
    if (estilo.rotuloFundo) fundosDosRotulos(container.querySelector('svg.cg-mapa-svg'), estilo.rotuloFundo);
    container.classList.add(estilo.classe || 'estilo-padrao');

    const legenda = el('mapa-legenda');
    if (legenda) {
      // Com as logos das instituições no repositório, a legenda é a fileira
      // de logos (coordenadora à parte, associadas em grupo), sem número
      // nem nome; sem elas, os chips de sigla.
      legenda.innerHTML = insts.every(function (i) { return i.logo; })
        ? legendaLogos(insts)
        : insts.map(function (i) { return estilo.legendaItem(i, ctx); }).join('');
      legenda.classList.add(estilo.classe || 'estilo-padrao');
      // Em tela estreita a legenda é uma linha que rola de lado
      // (abertura.css). Ao receber foco, o navegador só rola até uma logo
      // que esteja TODA fora da área visível; uma cortada pela borda (a
      // 640px a última passa 42px) fica cortada, com o anel de foco pela
      // metade. Rola o mínimo para ela inteira; `nearest` nos dois eixos
      // para a página não pular na vertical.
      legenda.addEventListener('focusin', function (e) {
        const alvo = e.target && e.target.closest ? e.target.closest('.leg-logo-link') : null;
        if (alvo && legenda.scrollWidth > legenda.clientWidth) alvo.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });
    }

    renderNotas(r);
    // Último gancho: o que o estilo quiser fazer com o DOM pronto (um rodapé
    // no bloco das notas, por exemplo).
    if (typeof estilo.depois === 'function') estilo.depois(container, ctx, r);
  }

  /** Quantos PPGs a Rede tem em cada nota: o bloco pequeno sobre o mapa. */
  function renderNotas(r) {
    const container = el('notas-mini-bars');
    if (!container) return;
    const contagem = {};
    (r.ppgs || []).forEach(function (p) {
      const n = p && p.nota != null && p.nota !== '' ? String(p.nota) : null;
      if (n) contagem[n] = (contagem[n] || 0) + 1;
    });
    const labels = ORDEM_NOTAS.filter(function (n) { return contagem[n]; });
    const maxVal = Math.max.apply(null, labels.map(function (n) { return contagem[n]; }).concat([1]));
    // O título diz de que são as notas: sem isso o "4" da nota e o "4" de
    // PPGs no disco da URCA pareciam a mesma coisa.
    const total = labels.reduce(function (s, n) { return s + contagem[n]; }, 0);
    const rotulo = container.parentElement && container.parentElement.querySelector('.cg-notas-mini-label');
    if (rotulo && total) rotulo.textContent = 'Notas CAPES · ' + total + ' PPGs';
    container.innerHTML = labels.map(function (n) {
      const nc = corNota(n);
      const pct = ((contagem[n] / maxVal) * 100).toFixed(0);
      return '<div class="notas-mini-row">'
        + '<span class="notas-mini-nota" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(n) + '</span>'
        + '<div class="notas-mini-track"><div class="notas-mini-fill" style="width:' + pct + '%;background:' + nc.bg + '"></div></div>'
        + '<span class="notas-mini-count">' + contagem[n] + '</span>'
        + '</div>';
    }).join('');
  }

  /* ============================================================
   * 1b. A Rede em números: três painéis ao redor do mapa.
   *
   * Cada painel conta uma coisa só, do jeito de um infográfico de
   * imprensa: a pergunta, a medida explicada numa linha, o gráfico, um
   * número de destaque com a leitura dele, e a fonte. Tudo vem pré-contado
   * em `publico/resumo.analises` (montar.py); a página é pública e não lê
   * coleção nenhuma. Barras em HTML, sem biblioteca.
   * ============================================================ */

  /** As cores oficiais dos 17 ODS, só para o selo numerado. */
  const ODS_COR = {
    1: '#E5243B', 2: '#DDA63A', 3: '#4C9F38', 4: '#C5192D', 5: '#FF3A21', 6: '#26BDE2',
    7: '#FCC30B', 8: '#A21942', 9: '#FD6925', 10: '#DD1367', 11: '#FD9D24', 12: '#BF8B2E',
    13: '#3F7E44', 14: '#0A97D9', 15: '#56C02B', 16: '#00689D', 17: '#19486A',
  };
  /**
   * O ícone da etiqueta "ODS": a roda dos 17 objetivos, em traço branco
   * (17 segmentos radiais), o símbolo da Agenda 2030 reduzido a um glifo.
   */
  const ICONE_RODA_ODS = (function () {
    let s = '';
    for (let k = 0; k < 17; k++) {
      const a = (k / 17) * Math.PI * 2;
      s += '<line x1="' + (8 + Math.cos(a) * 3.6).toFixed(2) + '" y1="' + (8 + Math.sin(a) * 3.6).toFixed(2)
        + '" x2="' + (8 + Math.cos(a) * 7.4).toFixed(2) + '" y2="' + (8 + Math.sin(a) * 7.4).toFixed(2) + '"></line>';
    }
    return '<svg class="ab-tag-roda" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
      + '<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' + s + '</g></svg>';
  })();

  /** Uma cor por série, quando as categorias não têm cor própria. */
  const SERIE_COR = ['#2E7D32', '#5DCAA5', '#EF9F27', '#85B7EB', '#F0997B', '#AFA9EC', '#8D6E63', '#1976D2'];

  function fmtInt(n) { return num(n).toLocaleString('pt-BR'); }
  function plural(q, um, muitos) { return fmtInt(q) + ' ' + (num(q) === 1 ? um : muitos); }
  function maxDe(lista, campo) {
    return Math.max.apply(null, [1].concat((lista || []).map(function (x) { return num(x[campo]); })));
  }

  /** Uma linha de barra: rótulo e valor em cima, a barra embaixo. */
  function barra(rotuloHtml, valor, pct, cor, titulo) {
    const w = Math.max(0, Math.min(100, num(pct)));
    return '<li class="ab-linha"' + (titulo ? ' title="' + esc(titulo) + '"' : '') + '>'
      + '<div class="ab-linha-topo"><span class="ab-rotulo">' + rotuloHtml + '</span>'
      + '<span class="ab-valor">' + esc(valor) + '</span></div>'
      + '<div class="ab-trilho"><div class="ab-fill" style="width:' + w.toFixed(1) + '%;background:' + esc(cor || 'var(--uc-primary)') + '"></div></div>'
      + '</li>';
  }

  /**
   * Um painel: { tag, titulo, medida, corpo (html), destaque: { icone, numero,
   * unidade, texto }, fonte, classe, filtroHtml }.
   */
  function painel(o) {
    return '<article class="ab-painel' + (o.classe ? ' ' + o.classe : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>'
      + '<header class="ab-painel-cab">'
      + (o.tag ? '<span class="ab-painel-tag">' + (o.icone || '') + esc(o.tag) + '</span>' : '')
      + '<h3 class="ab-painel-titulo">' + esc(o.titulo) + '</h3>'
      + (o.medida ? '<p class="ab-painel-medida">' + esc(o.medida) + '</p>' : '')
      + (o.filtroHtml || '')
      + '</header>'
      + '<div class="ab-painel-corpo">'
      + '<div class="ab-painel-grafico">' + o.corpo + '</div>'
      + '<div class="ab-painel-lado">' + destaque(o.destaque) + (o.extraHtml || '') + '</div>'
      + '</div>'
      + (o.fonte ? '<footer class="ab-painel-fonte"><i class="fi fi-rr-info" aria-hidden="true"></i><span>' + esc(o.fonte) + '</span></footer>' : '')
      + '</article>';
  }

  function destaque(d) {
    if (!d) return '';
    return '<div class="ab-destaque">'
      + '<span class="ab-destaque-icone" aria-hidden="true"><i class="fi ' + esc(d.icone || 'fi-rr-stats') + '" aria-hidden="true"></i></span>'
      + '<div class="ab-destaque-txt">'
      + '<span class="ab-destaque-num">' + esc(d.numero) + (d.unidade ? '<small>' + esc(d.unidade) + '</small>' : '') + '</span>'
      + '<p class="ab-destaque-leitura">' + esc(d.texto) + '</p>'
      + '</div></div>';
  }

  /** "Fome zero (2) e Ação climática (13)": os itens de maior contagem, por nome curto. */
  function lideres(itens, campo, rotuloDe) {
    if (!itens || !itens.length) return { n: 0, texto: '' };
    const topo = num(itens[0][campo]);
    const quem = itens.filter(function (i) { return num(i[campo]) === topo; }).slice(0, 3).map(rotuloDe);
    return { n: topo, texto: quem.join(', ').replace(/, ([^,]*)$/, ' e $1') };
  }

  /**
   * O que as VARIANTES de painel (só a prévia local as carrega, de
   * propostas/paineis.js) precisam: as mesmas funções dos painéis de
   * produção. Uma variante é `function (a, r)` que devolve o HTML do painel,
   * registrada em `window.CGT_ABERTURA_VARIANTES_EXTRA[tipo][nome]`, e entra
   * por `?ods=nome` ou `?politicas=nome`. Em produção vale o padrão.
   */
  window.CGT_ABERTURA_API = {
    painel: painel, destaque: destaque, barra: barra, lideres: lideres, maxDe: maxDe,
    esc: esc, num: num, fmtInt: fmtInt, plural: plural, fmtCompacto: fmtCompacto, fmtMoeda: fmtMoeda,
    ODS_COR: ODS_COR, SERIE_COR: SERIE_COR,
    // Para as propostas de visualização do orçamento (prévia): as mesmas
    // peças que as três seções de produção usam, e a caixa do PPG.
    linhaRubrica: linhaRubrica, corNota: corNota, COR_RUBRICA: COR_RUBRICA, el: el,
    abrirPopupPpg: function (r, p, origem) { return abrirPopupPpg(r, p, origem); },
  };

  /**
   * Uma proposta de visualização do ORÇAMENTO (só a prévia registra alguma,
   * em `window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento[nome]`, escolhida por
   * `?orcamento=nome`): ela desenha, num contêiner só no lugar dos KPIs, o
   * que as três seções de produção (KPIs, Comitê Gestor, valores por tema)
   * mostram. As duas seções de baixo ficam escondidas enquanto a proposta
   * está no ar. Em produção não há proposta registrada e nada disto roda.
   */
  function montarPropostaOrcamento(r, fn) {
    const grid = el('kpi-grid');
    if (!grid) return;
    const raiz = document.createElement('div');
    raiz.id = 'orcamento-proposta';
    grid.replaceWith(raiz);
    ['secao-comite', 'secao-financeiro'].forEach(function (id) { const s = el(id); if (s) s.hidden = true; });
    fn(r, window.CGT_ABERTURA_API, raiz);
  }
  function variante(tipo, padrao) {
    let nome = null;
    try { nome = new URLSearchParams(window.location.search).get(tipo); } catch (_) { /* sem URL */ }
    const extra = (window.CGT_ABERTURA_VARIANTES_EXTRA || {})[tipo] || {};
    return (nome && typeof extra[nome] === 'function') ? extra[nome] : padrao;
  }

  /**
   * ODS: a roda dos 17 objetivos (modelo escolhido pelo cliente em 02/10/2026
   * entre quatro). Cada fatia é um ODS na cor oficial, e a altura dela é em
   * quantos dos temas o objetivo aparece; o ausente fica baixo e cinza.
   *
   * Cada fatia é focável e carrega, em atributos `data-*`, o que a caixa de
   * informação mostra (nome, quantos temas, quais). Quem liga a caixa é
   * `ligarCaixaInfo`, depois que o HTML entra no DOM.
   */
  function painelOds(a, r) {
    const ods = a.ods || { itens: [], temas: 0, ausentes: [] };
    const info = {};
    ods.itens.forEach(function (i) { info[i.num] = { num: i.num, nome: i.nome, temas: num(i.temas), lista: [] }; });
    (ods.ausentes || []).forEach(function (i) { info[i.num] = info[i.num] || { num: i.num, nome: i.nome, temas: 0, lista: [] }; });
    // Quais temas citam cada ODS: é o que a caixa de informação conta.
    ((r && r.temas) || []).slice().sort(function (x, y) { return num(x.numero) - num(y.numero); }).forEach(function (t) {
      (t.ods || []).forEach(function (n) {
        const k = num(n);
        if (info[k]) info[k].lista.push((t.numero != null ? t.numero + '. ' : '') + t.tema);
      });
    });

    const C = 140, r0 = 54, passo = 360 / 17, folga = 1.2;
    function pt(raio, ang) { const g = (ang - 90) * Math.PI / 180; return [C + raio * Math.cos(g), C + raio * Math.sin(g)]; }
    let fatias = '', rotulos = '';
    for (let n = 1; n <= 17; n++) {
      const i = info[n] || { num: n, nome: 'ODS ' + n, temas: 0, lista: [] };
      const t = i.temas;
      const r1 = t ? 66 + 14 * t : 62;
      const a0 = (n - 1) * passo + folga, a1 = n * passo - folga;
      const p0 = pt(r1, a0), p1 = pt(r1, a1), p2 = pt(r0, a1), p3 = pt(r0, a0);
      const d = 'M' + f1(p0[0]) + ',' + f1(p0[1]) + ' A' + r1 + ',' + r1 + ' 0 0 1 ' + f1(p1[0]) + ',' + f1(p1[1])
        + ' L' + f1(p2[0]) + ',' + f1(p2[1]) + ' A' + r0 + ',' + r0 + ' 0 0 0 ' + f1(p3[0]) + ',' + f1(p3[1]) + ' Z';
      const quais = i.lista.length ? ' (' + i.lista.join('; ') + ')' : '';
      const rotuloA11y = 'ODS ' + n + ', ' + i.nome + ': ' + (t ? 'em ' + plural(t, 'tema', 'temas') + quais : 'não aparece em nenhum tema');
      fatias += '<path class="ab-fatia' + (t ? '' : ' ab-fatia-ausente') + '" d="' + d + '"' + (t ? ' fill="' + (ODS_COR[n] || '#999') + '"' : '')
        + ' tabindex="0" role="button" aria-label="' + esc(rotuloA11y) + '" data-info data-selo="' + n + '" data-num="' + n + '" data-nome="' + esc(i.nome)
        + '" data-temas="' + t + '" data-lista="' + esc(i.lista.join('|')) + '" data-cor="' + (ODS_COR[n] || '#999') + '"></path>';
      const pr = pt(r1 + 9, (a0 + a1) / 2);
      rotulos += '<text class="ab-roda-num" x="' + f1(pr[0]) + '" y="' + f1(pr[1]) + '" text-anchor="middle" dominant-baseline="central" aria-hidden="true">' + n + '</text>';
    }
    const svg = '<svg class="ab-roda" viewBox="0 0 280 280" role="group" aria-label="Roda dos 17 ODS; a altura de cada fatia é o número de temas que citam o objetivo. Cada fatia abre uma caixa com os detalhes.">'
      + fatias + rotulos
      + '<text class="ab-roda-centro" x="140" y="134" text-anchor="middle" aria-hidden="true">' + ods.itens.length + '</text>'
      + '<text class="ab-roda-centro-sub" x="140" y="152" text-anchor="middle" aria-hidden="true">de 17 ODS</text>'
      + '</svg>';
    // A caixa de informação fica num espaço reservado ABAIXO da roda, no lugar
    // da dica: por cima da roda ela cobria justamente o que a pessoa olha.
    const corpo = '<div class="ab-roda-caixa" data-info-area>' + svg + '</div>'
      + slotInfo('Fatia mais alta, mais temas citam o ODS (1, 2 ou 3); cinza e baixa, não aparece. Passe o mouse ou toque numa fatia para ver o nome e os temas.');

    const lid = lideres(ods.itens, 'temas', function (i) { return i.nome.split(' e ')[0].split(',')[0] + ' (' + i.num + ')'; });
    const ausentes = (ods.ausentes || []).map(function (x) { return x.nome + ' (' + x.num + ')'; }).join(', ');
    return painel({
      id: 'painel-ods', tag: 'ODS', icone: ICONE_RODA_ODS,
      titulo: 'Quais ODS a Rede mais aborda?',
      medida: 'A roda dos ODS: cada fatia é um objetivo, e a altura dela é em quantos dos ' + ods.temas + ' temas do plano de ação ele aparece.',
      corpo: corpo,
      destaque: {
        icone: 'fi-rr-globe', numero: fmtInt(ods.itens.length), unidade: ' de 17',
        texto: 'ODS estão na proposta. '
          + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' atravessam ' : ' atravessa ') + lid.n + ' dos ' + ods.temas + ' temas.' : '')
          + (ausentes ? ' Fora: ' + ausentes + '.' : ''),
      },
      fonte: 'ODS declarados em cada tema do plano de ação da proposta aprovada.',
    });
  }

  /** O espaço abaixo do gráfico: a dica, ou a caixa de informação do item. */
  function slotInfo(dica) {
    return '<div class="ab-info-slot">'
      + '<p class="ab-nota ab-info-dica">' + esc(dica) + '</p>'
      + '<div class="ab-info" role="status" aria-live="polite" hidden></div>'
      + '</div>';
  }

  /**
   * A caixa de informação dos painéis (roda dos ODS, blocos das políticas).
   *
   * Abre ao passar o mouse ou ao focar pelo teclado; um clique (ou Enter/
   * espaço, ou toque) a FIXA, e outro clique no mesmo item, um clique fora,
   * Esc ou o botão × fecham. Sem fixar, sai junto com o mouse. Fica num
   * espaço reservado abaixo do gráfico, no lugar da dica: por cima do gráfico
   * ela cobria justamente o que a pessoa olha.
   *
   * O painel marca a área com `data-info-area`, cada item com `data-info` e
   * `data-selo` (o que vai no selo), `data-nome`, `data-temas`, `data-lista`
   * (temas separados por |) e, se quiser, `data-cor`.
   */
  function ligarCaixaInfo(raizPainel) {
    const area = raizPainel && raizPainel.querySelector('[data-info-area]');
    const slot = raizPainel && raizPainel.querySelector('.ab-info-slot');
    if (!area || !slot) return;
    const info = slot.querySelector('.ab-info');
    const dica = slot.querySelector('.ab-info-dica');
    const itens = area.querySelectorAll('[data-info]');
    let fixa = null;

    function conteudo(f) {
      const selo = f.getAttribute('data-selo'), nome = f.getAttribute('data-nome');
      const t = num(f.getAttribute('data-temas'));
      const lista = (f.getAttribute('data-lista') || '').split('|').filter(Boolean);
      const cor = f.getAttribute('data-cor') || 'var(--uc-primary)';
      return '<div class="ab-info-cab"><span class="ab-info-selo" style="background:' + esc(cor) + '">' + esc(selo) + '</span>'
        + '<b>' + esc(nome) + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>'
        + '<p class="ab-info-linha">' + (t ? 'Em <b>' + esc(plural(t, 'tema', 'temas')) + '</b> do plano de ação:' : 'Não aparece em nenhum tema do plano de ação.') + '</p>'
        + (lista.length ? '<ul class="ab-info-lista">' + lista.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
    }

    function mostrar(f) {
      itens.forEach(function (x) { x.classList.toggle('ab-ativa', x === f); });
      info.innerHTML = conteudo(f);
      info.style.borderLeftColor = f.getAttribute('data-cor') || '';
      info.classList.toggle('ab-fixa', fixa === f);
      info.hidden = false;
      if (dica) dica.hidden = true;
      info.querySelector('.ab-info-fechar').addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }
    function fechar() {
      fixa = null;
      info.hidden = true;
      info.classList.remove('ab-fixa');
      if (dica) dica.hidden = false;
      itens.forEach(function (x) { x.classList.remove('ab-ativa'); });
    }
    /** Clique, toque, Enter ou espaço: fixa a caixa neste item, ou fecha se já estava fixa nele. */
    function alternar(f) {
      if (fixa === f) { fechar(); return; }
      fixa = f;
      mostrar(f);
    }

    itens.forEach(function (f) {
      f.addEventListener('mouseenter', function () { if (!fixa) mostrar(f); });
      f.addEventListener('mouseleave', function () { if (!fixa) fechar(); });
      f.addEventListener('focus', function () { if (!fixa) mostrar(f); });
      f.addEventListener('blur', function () { if (!fixa) fechar(); });
      f.addEventListener('click', function (e) { e.stopPropagation(); alternar(f); });
      // Um <button> já dispara click com Enter e espaço; elemento SVG não tem
      // nem .click(): para ele a tecla chama a mesma função do clique.
      if (f.tagName !== 'BUTTON') {
        f.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(f); }
        });
      }
    });
    document.addEventListener('click', function (e) { if (fixa && !area.contains(e.target) && !slot.contains(e.target)) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !info.hidden) { fechar(); } });
  }

  /**
   * Políticas públicas: blocos por nível de transversalidade (modelo escolhido
   * pelo cliente em 02/10/2026 entre quatro). Uma faixa por número de temas
   * que citam a política, da mais transversal à de um tema só; o bloco é
   * maior quanto mais temas. Cada bloco é um botão que abre a caixa de
   * informação (nome por extenso e os temas), ver ligarCaixaInfo.
   */
  function painelPoliticas(a, r) {
    const pol = a.politicas || { itens: [], temas: 0, total: 0 };
    // Quais temas citam cada política: é o que a caixa de informação conta.
    const porSigla = {};
    ((r && r.temas) || []).slice().sort(function (x, y) { return num(x.numero) - num(y.numero); }).forEach(function (t) {
      (t.politicas || []).forEach(function (sg) {
        const k = String(sg).trim().toUpperCase();
        (porSigla[k] = porSigla[k] || []).push((t.numero != null ? t.numero + '. ' : '') + t.tema);
      });
    });
    const niveis = {};
    pol.itens.forEach(function (i) { (niveis[i.temas] = niveis[i.temas] || []).push(i); });
    const ordem = Object.keys(niveis).map(Number).sort(function (x, y) { return y - x; });
    const blocos = '<div class="ab-blocos" data-info-area>' + ordem.map(function (t) {
      const lista = niveis[t].slice().sort(function (x, y) { return String(x.sigla).localeCompare(String(y.sigla)); });
      return '<div class="ab-blocos-nivel ab-blocos-n' + Math.min(3, t) + '">'
        + '<div class="ab-blocos-cab"><b>' + esc(plural(lista.length, 'política', 'políticas')) + '</b> em ' + esc(plural(t, 'tema', 'temas')) + '</div>'
        + '<div class="ab-blocos-fila">' + lista.map(function (i) {
          const quais = porSigla[String(i.sigla).toUpperCase()] || [];
          const rotuloA11y = i.sigla + ', ' + i.nome + ': em ' + plural(t, 'tema', 'temas') + (quais.length ? ' (' + quais.join('; ') + ')' : '');
          return '<button type="button" class="ab-bloco" aria-label="' + esc(rotuloA11y) + '" data-info data-selo="' + esc(i.sigla)
            + '" data-nome="' + esc(i.nome) + '" data-temas="' + t + '" data-lista="' + esc(quais.join('|')) + '">'
            + '<b>' + esc(i.sigla) + '</b>' + (t >= 2 ? '<span>' + esc(i.nome) + '</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    }).join('') + '</div>';
    const corpo = blocos + slotInfo('Quanto mais temas citam uma política, maior o bloco. Passe o mouse ou toque num bloco para ver o nome por extenso e os temas.');
    const lid = lideres(pol.itens, 'temas', function (i) { return i.sigla; });
    return painel({
      id: 'painel-politicas', tag: 'Políticas públicas', icone: '<i class="fi fi-rr-bank" aria-hidden="true"></i>',
      titulo: 'A quais políticas públicas a proposta responde?',
      medida: 'As políticas e estratégias nacionais do Anexo IV em blocos: quanto mais temas citam uma política, maior o bloco dela.',
      corpo: corpo,
      destaque: {
        icone: 'fi-rr-document', numero: fmtInt(pol.total), unidade: ' políticas',
        texto: 'citadas na proposta. ' + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' estão' : ' está') + ' em ' + lid.n + ' dos ' + pol.temas + ' temas.' : ''),
      },
      fonte: 'Anexo IV do Edital CAPES-Global.edu; vínculo declarado no plano de ação de cada tema.',
    });
  }

  /** O painel das bolsas tem filtro: toda a Rede, o Comitê Gestor ou um tema. */
  function painelBolsas(a, anos) {
    const grupos = (a.bolsas && a.bolsas.grupos) || [];
    if (!grupos.length) return '';
    // O periodo vem do resumo, nao fica escrito aqui: os anos das proprias
    // cotas (`analises.bolsas.anos`, 2027-2030 na plataforma da CAPES) e, na
    // falta deles, os exercicios do orcamento, que incluem o 2026 do custeio
    // do Comite Gestor.
    const anosB = (a.bolsas && a.bolsas.anos && a.bolsas.anos.length) ? a.bolsas.anos : (anos || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';
    const filtro = '<div class="ab-filtro" role="group" aria-label="Recorte das bolsas">'
      + grupos.map(function (g, i) {
        const rot = g.chave.indexOf('tema-') === 0 ? 'Tema ' + g.chave.slice(5) : g.nome;
        return '<button type="button" class="ab-filtro-btn" data-grupo="' + esc(g.chave) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '" title="' + esc(g.nome) + '">' + esc(rot) + '</button>';
      }).join('') + '</div>';
    return painel({
      id: 'painel-bolsas', classe: 'ab-painel-largo', tag: 'Bolsas', icone: '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>',
      titulo: 'Para onde vão as bolsas?',
      medida: 'Cotas de bolsa aprovadas por modalidade. Escolha o recorte: toda a Rede, o Comitê Gestor ou um dos temas.',
      filtroHtml: filtro,
      corpo: '<div id="bolsas-grafico"></div>',
      destaque: null,
      extraHtml: '<div id="bolsas-destaque"></div>',
      fonte: 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.',
    });
  }

  function desenharBolsas(g) {
    const graf = el('bolsas-grafico'), dest = el('bolsas-destaque');
    if (!graf || !dest || !g) return;
    const max = maxDe(g.modalidades, 'cotas');
    graf.innerHTML = g.modalidades.length
      ? '<p class="ab-grafico-titulo">' + esc(g.nome) + '</p><ul class="ab-barras">' + g.modalidades.map(function (m, i) {
        return barra(esc(m.nome), plural(m.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(m.valor), num(m.cotas) / max * 100, SERIE_COR[i % SERIE_COR.length], fmtMoeda(m.valor));
      }).join('') + '</ul>'
      : '<p class="ab-nota">Sem cotas de bolsa neste recorte.</p>';
    const topo = g.modalidades[0];
    const parte = topo && g.cotas ? Math.round(10 * num(topo.cotas) / num(g.cotas)) : 0;
    // "no Brasil", "no exterior": só a inicial baixa, o nome próprio fica.
    const destinos = (g.destinos || []).map(function (d) { return fmtInt(d.cotas) + ' ' + d.nome.charAt(0).toLowerCase() + d.nome.slice(1); }).join(' e ');
    dest.innerHTML = destaque({
      icone: 'fi-rr-graduation-cap', numero: fmtInt(g.cotas), unidade: ' cotas',
      texto: fmtCompacto(g.valor) + (g.chave === 'rede' ? ' em ' : ' no recorte ') + (g.chave === 'rede' ? 'toda a Rede' : g.nome) + '. '
        + (topo && parte ? parte + ' em cada 10 são de ' + topo.nome.toLowerCase() + '. ' : '')
        + (destinos ? 'Destino: ' + destinos + '.' : ''),
    });
  }

  function renderAnalises(r) {
    const a = r.analises;
    const esq = el('analises-esq'), dir = el('analises-dir'), base = el('analises-base'), wrap = el('analises-base-wrap');
    if (!a || !esq || !dir || !base) return;
    esq.innerHTML = variante('ods', painelOds)(a, r);
    dir.innerHTML = variante('politicas', painelPoliticas)(a, r);
    base.innerHTML = painelBolsas(a, r.anos);
    // Só depois de o HTML estar no DOM: a caixa de informação de cada painel.
    ligarCaixaInfo(esq);
    ligarCaixaInfo(dir);
    const grupos = (a.bolsas && a.bolsas.grupos) || [];
    if (grupos.length) {
      desenharBolsas(grupos[0]);
      base.querySelectorAll('.ab-filtro-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          base.querySelectorAll('.ab-filtro-btn').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
          desenharBolsas(grupos.find(function (g) { return g.chave === btn.getAttribute('data-grupo'); }));
        });
      });
    }
    if (wrap) wrap.hidden = false;
  }

  /* ============================================================
   * 2. KPIs financeiros
   * ============================================================ */

  function renderKpis(r) {
    const grid = el('kpi-grid');
    if (!grid) return;
    const total = num(r.resumo && r.resumo.total);
    const anos = (r.anos || []).join(' · ');
    // Execução ainda não é pública: a vitrine tem o aprovado. Os três cartões
    // de execução ficam em zero, como na página de divulgação antes do
    // primeiro gasto, e passam a andar quando o resumo trouxer `execucao`.
    const ex = r.execucao || {};
    const pago = num(ex.pago), empenhado = num(ex.empenhado), prestado = num(ex.prestado);
    const saldo = total - empenhado;
    const pendente = pago - prestado;
    const pctExec = total > 0 ? (pago / total) * 100 : 0;
    const pctSaldo = total > 0 ? (saldo / total) * 100 : 0;
    const pctPend = pago > 0 ? (pendente / pago) * 100 : 0;

    function cartao(rot, val, sub, pct, cor) {
      return '<div class="cg-kpi-card">'
        + '<span class="kpi-label">' + esc(rot) + '</span>'
        + '<span class="kpi-value">' + esc(val) + '</span>'
        + (pct === null
          ? '<span class="kpi-sub">' + esc(sub) + '</span>'
          : '<div class="kpi-progress-wrap"><span class="kpi-sub">' + esc(sub) + '</span>'
            + '<div class="kpi-progress-bar"><div class="kpi-progress-fill" style="width:'
            + Math.min(pct, 100).toFixed(1) + '%;background:' + cor + '"></div></div></div>')
        + '</div>';
    }
    grid.innerHTML =
      cartao('Orçamento Total', fmtCompacto(total), anos, null, '')
      + cartao('Executado', fmtCompacto(pago), pctExec.toFixed(1) + '% do orçamento', pctExec, 'var(--color-primary)')
      + cartao('Saldo Disponível', fmtCompacto(saldo), pctSaldo.toFixed(1) + '% restante', pctSaldo, 'var(--color-info)')
      + cartao('Prestação Pendente', fmtCompacto(pendente), pctPend.toFixed(1) + '% do pago', pctPend, 'var(--color-warning)');
  }

  /* ============================================================
   * 3. Comitê Gestor: missões, ações e bolsas, por instituição
   * ============================================================ */

  function renderComite(r) {
    const container = el('comite-barras');
    const secao = el('secao-comite');
    if (!container) return;
    const insts = (r.comite && r.comite.instituicoes) || [];
    if (!insts.length) { if (secao) secao.hidden = true; return; }
    const anos = r.anos || [];
    const corDe = {};
    (r.ies || []).forEach(function (i) { corDe[i.sigla] = i.cor; });

    const dados = insts.map(function (inst) {
      const m = linhaRubrica(inst.rubricas, 'missoes_trabalho');
      const a = linhaRubrica(inst.rubricas, 'acoes_institucionais') || linhaRubrica(inst.rubricas, 'manutencao_projetos');
      const b = linhaRubrica(inst.rubricas, 'bolsas');
      const t = linhaRubrica(inst.rubricas, 'Total');
      return {
        nome: inst.ies,
        missao: m ? num(m.total) : 0, acao: a ? num(a.total) : 0, bolsa: b ? num(b.total) : 0,
        total: t ? num(t.total) : 0,
        raw: { m: m, a: a, b: b },
      };
    }).sort(function (x, y) { return y.total - x.total; });

    const totM = dados.reduce(function (s, d) { return s + d.missao; }, 0);
    const totA = dados.reduce(function (s, d) { return s + d.acao; }, 0);
    const totB = dados.reduce(function (s, d) { return s + d.bolsa; }, 0);
    const maxVal = Math.max.apply(null, dados.map(function (d) { return d.total; }).concat([1]));

    const titulo = secao ? secao.querySelector('.section-title') : null;
    if (titulo) {
      titulo.innerHTML = 'Comitê Gestor: Missões, Ações e Bolsas '
        + '<span class="abertura-sub">Missões ' + esc(fmtMoeda(totM)) + ' · Ações ' + esc(fmtMoeda(totA))
        + ' · Bolsas ' + esc(fmtMoeda(totB)) + ' · Total ' + esc(fmtMoeda(totM + totA + totB))
        + ' em ' + anos.length + ' anos</span>';
    }

    container.innerHTML =
      '<div class="comite-legenda">'
      + '<span class="comite-leg-item"><span class="comite-leg-dot" style="background:' + COR_RUBRICA.missoes_trabalho + '"></span>Missões</span>'
      + '<span class="comite-leg-item"><span class="comite-leg-dot" style="background:' + COR_RUBRICA.acoes_institucionais + '"></span>Ações Institucionais</span>'
      + '<span class="comite-leg-item"><span class="comite-leg-dot" style="background:' + COR_RUBRICA.bolsas + '"></span>Bolsas</span>'
      + '</div>'
      + dados.map(function (d, idx) {
        const pm = ((d.missao / maxVal) * 100).toFixed(1);
        const pa = ((d.acao / maxVal) * 100).toFixed(1);
        const pb = ((d.bolsa / maxVal) * 100).toFixed(1);
        const cor = corDe[d.nome] || '#999';
        return '<div class="comite-row-wrap">'
          + '<div class="comite-row comite-row-click" data-idx="' + idx + '" role="button" tabindex="0"'
          + ' aria-expanded="false" aria-controls="comite-popup-' + idx + '">'
          + '<span class="comite-nome" style="border-left:3px solid ' + cor + ';padding-left:8px">' + esc(d.nome) + '</span>'
          + '<div class="comite-bar-track">'
          + '<div class="comite-bar-seg" style="width:' + pm + '%;background:' + COR_RUBRICA.missoes_trabalho + '" title="Missões: ' + esc(fmtMoeda(d.missao)) + '"></div>'
          + '<div class="comite-bar-seg" style="width:' + pa + '%;background:' + COR_RUBRICA.acoes_institucionais + '" title="Ações: ' + esc(fmtMoeda(d.acao)) + '"></div>'
          + '<div class="comite-bar-seg" style="width:' + pb + '%;background:' + COR_RUBRICA.bolsas + '" title="Bolsas: ' + esc(fmtMoeda(d.bolsa)) + '"></div>'
          + '</div>'
          + '<span class="comite-valor">' + esc(fmtMoeda(d.total)) + '</span>'
          + '</div>'
          + '<div class="comite-popup" id="comite-popup-' + idx + '" hidden></div>'
          + '</div>';
      }).join('')
      + '<p class="abertura-dica">Clique em uma barra para ver o detalhamento por ano</p>';

    function abrir(row) {
      const idx = Number(row.dataset.idx);
      const popup = el('comite-popup-' + idx);
      const d = dados[idx];
      container.querySelectorAll('.comite-popup').forEach(function (p) { if (p !== popup) p.hidden = true; });
      container.querySelectorAll('.comite-row-click').forEach(function (x) { if (x !== row) x.setAttribute('aria-expanded', 'false'); });
      if (!popup.hidden) { popup.hidden = true; row.setAttribute('aria-expanded', 'false'); return; }
      const vals = function (l) { return anos.map(function (_, i) { return l && l.valores ? num(l.valores[i]) : 0; }); };
      const mv = vals(d.raw.m), av = vals(d.raw.a), bv = vals(d.raw.b);
      const tv = mv.map(function (v, i) { return v + av[i] + bv[i]; });
      const linha = function (rot, cls, v) {
        return '<span class="' + cls + '-label">' + esc(rot) + '</span>'
          + v.map(function (x) { return '<span class="' + cls + '-val">' + esc(fmtMoeda(x)) + '</span>'; }).join('');
      };
      popup.innerHTML = '<div class="comite-popup-title">' + esc(d.nome) + ': detalhamento por ano</div>'
        + '<div class="comite-popup-grid" style="grid-template-columns:auto repeat(' + anos.length + ', 1fr)">'
        + '<span></span>' + anos.map(function (a) { return '<span class="comite-popup-hdr">' + esc(a) + '</span>'; }).join('')
        + linha('Missões', 'comite-popup', mv) + linha('Ações', 'comite-popup', av) + linha('Bolsas', 'comite-popup', bv)
        + linha('Total', 'comite-popup-total', tv)
        + '</div>';
      popup.hidden = false;
      row.setAttribute('aria-expanded', 'true');
    }
    container.querySelectorAll('.comite-row-click').forEach(function (row) {
      row.addEventListener('click', function () { abrir(row); });
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(row); }
      });
    });
  }

  /* ============================================================
   * 4. Valores por tema, ano a ano, com os PPGs de cada um
   * ============================================================ */

  function renderTemas(r) {
    const container = el('temas-cards');
    const secao = el('secao-financeiro');
    if (!container) return;
    const temas = r.temas || [];
    if (!temas.length) { if (secao) secao.hidden = true; return; }
    const anos = r.anos || [];
    const coordenadora = ((r.ies || []).find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla;
    const corDe = {};
    (r.ies || []).forEach(function (i) { corDe[i.sigla] = i.cor; });

    const maxTotal = Math.max.apply(null, temas.map(function (t) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      return tot ? num(tot.total) : 0;
    }).concat([1]));

    function blocoInst(ppgs) {
      const porInst = {};
      ppgs.forEach(function (p) { (porInst[p.ies] = porInst[p.ies] || []).push(p); });
      return Object.keys(porInst).map(function (inst) {
        const lista = porInst[inst];
        return '<div class="tema-inst-block">'
          + '<div class="tema-inst-hdr">'
          + '<span class="tema-inst-dot" style="background:' + esc(corDe[inst] || '#999') + '"></span>'
          + '<span class="tema-inst-name">' + esc(inst) + '</span>'
          + '<span class="tema-inst-val">' + lista.length + ' PPG' + (lista.length === 1 ? '' : 's') + '</span>'
          + '</div>'
          + lista.map(function (p, i) {
            const nc = corNota(p.nota);
            // Com orçamento próprio no resumo, o nome é um botão que abre o
            // detalhamento do PPG (como na página de divulgação); sem ele,
            // texto, como sempre foi.
            const idx = (r.ppgs || []).indexOf(p);
            const nome = p.orcamento && idx >= 0
              ? '<button type="button" class="tema-ppg-nome tema-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog">' + esc(p.ppg) + '</button>'
              : '<span class="tema-ppg-nome">' + esc(p.ppg) + '</span>';
            return '<div class="tema-ppg-line' + (i === lista.length - 1 ? ' tema-ppg-last' : '') + '">'
              + '<span class="tema-ppg-nota" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(p.nota || '–') + '</span>'
              + nome
              + '</div>';
          }).join('')
          + '</div>';
      }).join('');
    }

    container.innerHTML = temas.map(function (t, idx) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      const total = tot ? num(tot.total) : 0;
      const pct = ((total / maxTotal) * 100).toFixed(0);
      const pills = anos.map(function (a, i) {
        const v = tot && tot.valores ? num(tot.valores[i]) : 0;
        // Ano em que o tema nao tem valor (2026, que na plataforma da CAPES
        // e' so' do Comite Gestor) nao vira pílula de R$ 0,00.
        return v ? '<span class="tema-ano-pill">' + esc(a) + ': ' + esc(fmtMoeda(v)) + '</span>' : '';
      }).join('');
      const doTema = (r.ppgs || []).filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const esq = doTema.filter(function (p) { return p.ies === coordenadora; });
      const dir = doTema.filter(function (p) { return p.ies !== coordenadora; });
      return '<div class="tema-card" id="tema-card-' + idx + '">'
        + '<div class="tema-card-header" role="button" tabindex="0" aria-expanded="false">'
        + '<div class="tema-card-left">'
        + '<span class="tema-card-nome">' + esc(t.tema) + '</span>'
        + '<div class="tema-card-anos">' + pills + '</div>'
        + '</div>'
        + '<div class="tema-card-right">'
        + '<span class="tema-card-total">' + esc(fmtMoeda(total)) + '</span>'
        + '<i class="fi fi-rr-angle-down ppg-card-chevron" aria-hidden="true"></i>'
        + '</div>'
        + '</div>'
        + '<div class="tema-card-bar"><div class="tema-card-bar-fill" style="width:' + pct + '%"></div></div>'
        + '<div class="tema-card-body"><div class="tema-body-grid">'
        + '<div class="tema-body-col">' + blocoInst(esq) + '</div>'
        + '<div class="tema-body-col">' + blocoInst(dir) + '</div>'
        + '</div></div>'
        + '</div>';
    }).join('');

    container.querySelectorAll('.tema-card-header').forEach(function (h) {
      const alternar = function () {
        const card = h.parentElement;
        card.classList.toggle('open');
        h.setAttribute('aria-expanded', card.classList.contains('open') ? 'true' : 'false');
      };
      h.addEventListener('click', alternar);
      h.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); }
      });
    });
    container.querySelectorAll('.tema-ppg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = (r.ppgs || [])[Number(b.getAttribute('data-ppg'))];
        if (p) abrirPopupPpg(r, p, b);
      });
    });
  }

  /**
   * O orçamento de um PPG, na caixa da família `.ppg-popup` de
   * capes-global.css (a mesma da página de divulgação): tabela por exercício
   * e rubrica, total, as cotas de bolsa estimadas por modalidade e a
   * ressalva de que é rateio por programa, não teto. Fecha com ×, Esc ou
   * clique fora; o foco volta ao botão que abriu.
   *
   * A tabela vem em duas formas, as duas no DOM, e quem escolhe a que
   * aparece é a largura da janela (abertura.css): a larga, com os exercícios
   * em colunas e os valores por extenso (659px), e, até 480px, a estreita,
   * transposta (exercícios em linhas, rubricas em colunas) e com valores
   * compactos, que cabe na caixa de 356px a 390 sem rolar de lado. Girar o
   * celular com a caixa aberta troca uma pela outra sem refazer nada. Na
   * estreita, linhas e colunas diferem do total em milhares de reais: a
   * legenda dela diz isso, e a frase dos centavos da ressalva do dado, que
   * só vale para a larga, fica num trecho que a estreita esconde.
   */
  function fecharPopupPpg() {
    const o = document.getElementById('ppg-popup-overlay');
    if (!o) return;
    const volta = o._volta;
    o.remove();
    const antes = o._overflow || ['', ''];
    document.documentElement.style.overflow = antes[0] || '';
    document.body.style.overflow = antes[1] || '';
    document.body.classList.remove('ppg-popup-aberta');
    document.removeEventListener('keydown', escPopupPpg);
    if (volta && volta.focus) volta.focus();
  }
  function escPopupPpg(e) {
    if (e.key === 'Escape') { fecharPopupPpg(); return; }
    if (e.key === 'Tab') {
      // A caixa tem um só focável (o ×): Tab e Shift+Tab ficam nele, em vez
      // de saírem para a página atrás do véu.
      const o = document.getElementById('ppg-popup-overlay');
      if (!o) return;
      e.preventDefault();
      const x = o.querySelector('.ppg-popup-close');
      if (x) x.focus();
    }
  }

  function abrirPopupPpg(r, p, origem) {
    fecharPopupPpg();
    const o = p.orcamento || {};
    const anos = o.anos || [];
    const nc = corNota(p.nota);
    const tema = Array.isArray(p.temas) ? p.temas[0] : '';
    const linha = function (rotulo, valores, total, classe) {
      return '<tr' + (classe ? ' class="' + classe + '"' : '') + '><th scope="row">' + esc(rotulo) + '</th>'
        + anos.map(function (_, i) { return '<td>' + esc(fmtMoeda(num((valores || [])[i]))) + '</td>'; }).join('')
        + '<td>' + esc(fmtMoeda(num(total))) + '</td></tr>';
    };
    const tot = o.totais || {};
    const c = o.cotas || {};
    const chips = [['DS Brasil', c.doutorado_sanduiche_brasil], ['DS Exterior', c.doutorado_sanduiche_exterior],
                   ['Capacitação', c.capacitacao], ['Prof. Vis. BR', c.prof_visitante_brasil], ['Total', c.total]];
    // A ressalva do dado, em frases: a que fala dos centavos só vale para a
    // tabela larga (abertura.css a esconde junto com ela).
    const frases = String((r.ppgs_orcamento && r.ppgs_orcamento.nota) || '').trim().split(/\.\s+/)
      .filter(Boolean).map(function (f, i, todas) { return i < todas.length - 1 ? f + '.' : f; });
    const nota = frases.filter(function (f) { return !/centavo/i.test(f); }).join(' ');
    const centavos = frases.filter(function (f) { return /centavo/i.test(f); }).join(' ');
    // A forma estreita. O valor é o fmtCompacto sem o "R$" (a legenda
    // abaixo da tabela diz a moeda), em reais inteiros abaixo de mil e sem
    // o "1000 mil" que ele daria logo abaixo de um milhão: arredondado,
    // esse milhar já é "1,00 mi".
    const compacto = function (v) {
      const n = Math.round(num(v));
      if (Math.round(n / 1e3) >= 1000) return (n / 1e6).toFixed(2).replace('.', ',') + ' mi';
      if (n >= 1e3) return Math.round(n / 1e3) + ' mil';
      return String(n);
    };
    const rubricas = [['Missões', o.missoes_trabalho, tot.missoes_trabalho],
                      ['Manutenção', o.manutencao_projetos, tot.manutencao_projetos],
                      ['Bolsas', o.bolsas, tot.bolsas],
                      ['Total', o.total, tot.total]];
    const linhaEstreita = function (rotulo, valor, classe) {
      return '<tr' + (classe ? ' class="' + classe + '"' : '') + '><th scope="row">' + esc(rotulo) + '</th>'
        + rubricas.map(function (rb) { return '<td>' + esc(compacto(valor(rb))) + '</td>'; }).join('') + '</tr>';
    };
    const estreita = '<div class="ppg-popup-estreita">'
      + '<table class="ppg-popup-table"><caption class="sr-only">Orçamento do PPG por exercício, em reais</caption>'
      + '<thead><tr><th scope="col"><span class="sr-only">Exercício</span></th>'
      + rubricas.map(function (rb) { return '<th scope="col">' + esc(rb[0]) + '</th>'; }).join('') + '</tr></thead><tbody>'
      + anos.map(function (a, i) { return linhaEstreita(a, function (rb) { return (rb[1] || [])[i]; }); }).join('')
      + linhaEstreita('Total', function (rb) { return rb[2]; }, 'ppg-popup-total')
      + '</tbody></table>'
      + '<p class="ppg-popup-legenda">Valores em reais, arredondados: as somas podem diferir em alguns milhares de reais.</p></div>';
    const overlay = document.createElement('div');
    overlay.id = 'ppg-popup-overlay';
    overlay.className = 'ppg-popup-overlay';
    // A cor da rede, como em #abertura (a caixa mora fora dele): o total da
    // tabela no escuro sai dela (abertura.css).
    overlay.style.setProperty('--uc-primary', String(r.cor_primaria || '#2E7D32'));
    overlay.innerHTML = '<div class="ppg-popup" role="dialog" aria-modal="true" aria-labelledby="ppg-popup-titulo">'
      + '<div class="ppg-popup-header"><div>'
      + (p.nota ? '<span class="tema-ppg-nota ppg-popup-nota-badge" style="background:' + nc.bg + ';color:' + nc.text + '">' + esc(p.nota) + '</span>' : '')
      + '<span class="ppg-popup-title" id="ppg-popup-titulo">' + esc(p.ppg) + '</span>'
      + '<span class="ppg-popup-subtitle">' + esc([p.ies, tema].filter(Boolean).join(' · ')) + '</span>'
      + '</div><button type="button" class="ppg-popup-close" aria-label="Fechar">✕</button></div>'
      + '<table class="ppg-popup-table"><caption class="sr-only">Orçamento do PPG por exercício, em reais</caption>'
      + '<thead><tr><th scope="col"><span class="sr-only">Rubrica</span></th>'
      + anos.map(function (a) { return '<th scope="col">' + esc(a) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
      + linha('Missões', o.missoes_trabalho, tot.missoes_trabalho)
      + linha('Manutenção', o.manutencao_projetos, tot.manutencao_projetos)
      + linha('Bolsas', o.bolsas, tot.bolsas)
      + linha('Total', o.total, tot.total, 'ppg-popup-total')
      + '</tbody></table>'
      + estreita
      + (c.total ? '<h4 class="ppg-popup-section-title" style="margin-top:16px">Bolsas estimadas (4 anos)</h4>'
        + '<div class="ppg-popup-bolsas">' + chips.map(function (x) {
          return '<span class="ppg-bolsa-item">' + esc(x[0]) + ': <strong>' + esc(num(x[1])) + '</strong></span>';
        }).join('<span class="ppg-bolsa-sep" aria-hidden="true">|</span>') + '</div>' : '')
      + (nota
        ? '<p class="ppg-popup-nota">' + esc(nota) + (centavos ? ' <span class="ppg-popup-nota-centavos">' + esc(centavos) + '</span>' : '') + '</p>'
        : centavos ? '<p class="ppg-popup-nota ppg-popup-nota-centavos">' + esc(centavos) + '</p>' : '')
      + '</div>';
    overlay._volta = origem;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) fecharPopupPpg(); });
    overlay.querySelector('.ppg-popup-close').addEventListener('click', fecharPopupPpg);
    document.addEventListener('keydown', escPopupPpg);
    // A página atrás do véu não rola enquanto a caixa está aberta, e os
    // flutuantes (VLibras) saem da frente (abertura.css, body.ppg-popup-aberta).
    // Nos dois, html e body: quando o html já tem overflow-x próprio (o site
    // o usa contra rolagem lateral), o do body não sobe para a janela.
    overlay._overflow = [document.documentElement.style.overflow, document.body.style.overflow];
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.classList.add('ppg-popup-aberta');
    document.body.appendChild(overlay);
    overlay.querySelector('.ppg-popup-close').focus();
  }

  /* ============================================================
   * 5. As logos da rede no hero
   * ============================================================ */

  /**
   * O hero já está montado quando o resumo chega (ele sobe antes do
   * Firebase, para quem chega ver o globo e não uma tela preta). As logos
   * entram depois, pela porta que o widget abriu para isso. E, como esta
   * página não tem barra superior para o widget observar, quem esconde a
   * barra de logos quando o hero sai da tela é este observador.
   */
  function logosNoHero(r) {
    const lista = Array.isArray(r.hero_logos) ? r.hero_logos : [];
    if (!lista.length) return;
    const hero = el('hero');
    if (!hero) return;
    let tentativas = 0;
    const tentar = function () {
      const w = window.CapesHeroGlobo;
      // O mount faz do próprio #hero o .hgo-root; antes disso não há onde pôr.
      if (w && w.logos && hero.classList.contains('hgo-root')) {
        const barra = w.logos(hero, lista);
        if (barra && 'IntersectionObserver' in window) {
          new IntersectionObserver(function (ent) {
            ent.forEach(function (e) {
              barra.classList.toggle('hgo-logos-hidden', !(e.isIntersecting && e.intersectionRatio > 0.45));
            });
          }, { threshold: [0, 0.45, 0.5, 1] }).observe(hero);
        }
        return;
      }
      if (++tentativas < 40) setTimeout(tentar, 250);
    };
    tentar();
  }

  /* ---------- Início ---------- */

  async function init() {
    let r = null;
    try {
      r = await lerResumo();
    } catch (e) {
      // Sem a regra publicada, ou sem o documento, a abertura é só o globo,
      // que é o que esta página sempre foi. Fica o aviso no console.
      console.warn('[CGT] abertura: sem publico/resumo:', e && e.code ? e.code : e);
      return;
    }
    if (!r) return;
    raiz.hidden = false;
    document.body.classList.add('tem-abertura');
    raiz.style.setProperty('--uc-primary', String(r.cor_primaria || '#2E7D32'));
    const propostaOrc = variante('orcamento', null);
    if (propostaOrc) {
      try { montarPropostaOrcamento(r, propostaOrc); } catch (e) { console.warn('[CGT] abertura orçamento (proposta):', e); }
    } else {
      try { renderKpis(r); } catch (e) { console.warn('[CGT] abertura KPIs:', e); }
      try { renderComite(r); } catch (e) { console.warn('[CGT] abertura comitê:', e); }
      try { renderTemas(r); } catch (e) { console.warn('[CGT] abertura temas:', e); }
    }
    try { renderAnalises(r); } catch (e) { console.warn('[CGT] abertura análises:', e); }
    renderMapa(r).catch(function (e) { console.warn('[CGT] abertura mapa:', e); });
    logosNoHero(r);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
