/* ======================================================================
   bolsas-mosaico.js: proposta C, "Mosaico da verba", para o painel
   "Para onde vao as bolsas?" da abertura publica da rede (previa local,
   20/10/2026). So a previa carrega este arquivo.

   Um treemap em SVG, sem biblioteca: a area de cada retangulo e o VALOR
   em reais das cotas de bolsa (o retrato de onde esta o dinheiro), com um
   alternador para ver a mesma area por cotas. O primeiro nivel sao as
   instancias de alocacao (Comite Gestor e os temas; Toda a Rede e o todo
   do quadro, dito na linha de cima e no destaque, nunca um bloco somado
   aos outros), cada uma com contorno e faixa de titulo; o segundo nivel
   sao as modalidades dentro de cada instancia, pintadas pelo mapa FIXO de
   cores por modalidade (sempre pela chave, nunca pelo indice: a mesma
   modalidade tem a mesma cor em qualquer recorte). Rotulo direto dentro
   do retangulo quando nome e valor cabem; quando nao cabem, o detalhe fica
   no hover/foco e na legenda. Legenda das modalidades em cima, tabela
   completa (cotas, valores e destinos) num <details>. Em tela estreita o
   mosaico vira faixas empilhadas por instancia, 100% de largura, com os
   rotulos em fichas abaixo de cada faixa.

   A caixa de detalhe reusa o espaco e as classes da caixa padrao dos
   paineis (api.slotInfo + .ab-info), mas com fiacao e conteudo proprios:
   a api.ligarCaixaInfo escreve "Em N temas do plano de acao", frase dos
   paineis de ODS e politicas que aqui nao faz sentido.

   Tudo vem de r.analises.bolsas do doc `publico/resumo` (nenhum numero e
   fixado aqui; nada e lido de colecao). Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas.mosaico; abertura.js a chama
   uma vez com (r, api, raiz) quando a URL tem ?bolsas=mosaico. Em
   producao nada disto e carregado.
   ====================================================================== */
(function () {
  'use strict';

  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas = window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas || {};

  /* O mapa fixo de cor por modalidade (identidade do site, validado para
     daltonismo). Os mesmos valores estao no CSS como custom properties
     --bolsa-<chave>, que pintam o desenho; o hex daqui e a reserva do
     var() e da a luminancia do rotulo interno (tinta ou branco). */
  const COR_MODALIDADE = {
    doutorado_sanduiche: '#2E7D32',
    prof_visitante_brasil: '#5DCAA5',
    capacitacao: '#EF9F27',
    prof_visitante_senior: '#4D96E0',
    pos_doutorado: '#F0997B',
  };
  /* Modalidade que o dado trouxer fora do mapa: uma cor neutra, que nao se
     confunde com as cinco (nunca se pinta pelo indice). */
  const COR_RESERVA = '#8D6E63';

  /* Medidas do mosaico, em px: a faixa de titulo de cada regiao, a folga
     interna do corpo, a metade do vao entre regioes, a dobra de 1px por
     lado de cada retangulo (o gap de 2px entre vizinhos) e a largura
     abaixo da qual o mosaico vira faixas empilhadas. */
  const CAB = 20, PAD = 4, MEIO_VAO = 3, DOBRA = 1, ESTREITO = 430;
  /* Largura estimada de um caractere, em em (Inter): decide se um rotulo
     cabe ANTES de desenhar; texto nunca e cortado com overflow. */
  const EM_POR_CHAR = 0.58;

  function medir(texto, px) { return String(texto || '').length * px * EM_POR_CHAR; }

  /** Tinta escura ou branca sobre uma cor solida, pelo maior contraste
      (luminancia WCAG, a mesma conta da proposta de orcamento). */
  function textoSobre(hex) {
    const h = String(hex || '#999999').replace('#', '');
    const hh = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h.slice(0, 6);
    function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    const L = 0.2126 * lin(parseInt(hh.slice(0, 2), 16))
      + 0.7152 * lin(parseInt(hh.slice(2, 4), 16))
      + 0.0722 * lin(parseInt(hh.slice(4, 6), 16));
    return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#1a1a1a' : '#ffffff';
  }

  /**
   * Treemap squarified (Bruls, Huizing e van Wijk), a mesma implementacao
   * da proposta de orcamento: `itens` = [{ v, ... }] em ordem decrescente
   * de v, todos > 0; devolve [{ x, y, w, h, item }] dentro do retangulo
   * (x, y, w, h), com area proporcional a v.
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

  /** Divide um nome em ate DUAS linhas que caibam em `limite` px; null
      quando nem assim cabe (o retangulo fica sem rotulo interno e o
      detalhe vai para o hover/foco e a legenda; nunca se corta texto). */
  function quebrar(texto, limite, px) {
    const t = String(texto || '');
    if (medir(t, px) <= limite) return [t];
    const palavras = t.split(' ');
    if (palavras.length < 2) return null;
    const linhas = [];
    let atual = '';
    for (let i = 0; i < palavras.length; i++) {
      const tentativa = atual ? atual + ' ' + palavras[i] : palavras[i];
      if (medir(tentativa, px) <= limite) { atual = tentativa; continue; }
      if (!atual) return null;
      linhas.push(atual);
      atual = palavras[i];
      if (linhas.length === 2) return null;
      if (medir(atual, px) > limite) return null;
    }
    if (atual) linhas.push(atual);
    return linhas.length > 2 ? null : linhas;
  }

  function debounce(fn, ms) {
    let t = null;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  function minusculaInicial(s) {
    const t = String(s || '');
    return t.charAt(0).toLowerCase() + t.slice(1);
  }

  /* ====================================================================
   * A proposta
   * ==================================================================== */

  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas['mosaico'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural;
    raiz.classList.add('ab-bolsas-mosaico');

    /* ---------- O dado, preparado uma vez ---------- */

    const bolsas = (r && r.analises && r.analises.bolsas) || {};
    const grupos = (bolsas.grupos || []).filter(function (g) { return g && g.chave; });
    if (!grupos.length) { raiz.innerHTML = ''; return; }

    const rede = grupos.find(function (g) { return g.chave === 'rede'; }) || null;
    const nomeRede = (rede && rede.nome) || 'Toda a Rede';
    /* As particoes do mosaico: tudo MENOS `rede` (rede = Comite Gestor +
       temas; somar a rede com os outros dobraria o total). */
    const partes = grupos.filter(function (g) { return g.chave !== 'rede'; });
    function somaDe(lista, campo) {
      return (lista || []).reduce(function (s, x) { return s + num(x[campo]); }, 0);
    }
    const vTotal = rede ? num(rede.valor) : somaDe(partes, 'valor');
    const cTotal = rede ? num(rede.cotas) : somaDe(partes, 'cotas');

    /* Agregado por modalidade na Rede inteira (legenda e destaque): o do
       grupo `rede` quando existe; senao, somado das particoes. As
       modalidades sao iteradas como vierem, sem presumir quais sao. */
    let agregados;
    if (rede && rede.modalidades && rede.modalidades.length) {
      agregados = rede.modalidades.slice();
    } else {
      const porChave = {};
      agregados = [];
      partes.forEach(function (g) {
        (g.modalidades || []).forEach(function (m) {
          const k = String(m.chave);
          if (!porChave[k]) { porChave[k] = { chave: m.chave, nome: m.nome, cotas: 0, valor: 0 }; agregados.push(porChave[k]); }
          porChave[k].cotas += num(m.cotas);
          porChave[k].valor += num(m.valor);
        });
      });
    }
    agregados = agregados.slice().sort(function (a, b) { return num(b.valor) - num(a.valor); });

    /* O periodo vem do proprio dado das bolsas e, na falta dele, dos
       exercicios do orcamento, como o painel de producao faz. */
    const anosB = (bolsas.anos && bolsas.anos.length) ? bolsas.anos : ((r && r.anos) || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';

    function corDe(chave) { return COR_MODALIDADE[chave] || COR_RESERVA; }
    function varDe(chave) { return '--bolsa-' + String(chave || '').replace(/[^a-z0-9_-]/gi, ''); }
    /** A tinta do desenho: a custom property do CSS, com o hex de reserva. */
    function fillDe(chave) { return 'var(' + varDe(chave) + ', ' + corDe(chave) + ')'; }
    /** "tema-1" vira "Tema 1"; o Comite Gestor fica com o nome dele. */
    function rotuloCurto(g) {
      return String(g.chave).indexOf('tema-') === 0 ? 'Tema ' + String(g.chave).slice(5) : String(g.nome || g.chave);
    }
    /** "T1", "CG": o ultimo recurso da faixa de titulo numa regiao estreita. */
    function siglaDe(g) {
      if (String(g.chave).indexOf('tema-') === 0) return 'T' + String(g.chave).slice(5);
      return String(g.nome || '').split(' ').map(function (w) { return w.charAt(0); }).join('').toUpperCase().slice(0, 3);
    }
    function destinosDe(g) {
      return (g.destinos || []).map(function (d) { return fmtInt(d.cotas) + ' ' + minusculaInicial(d.nome); }).join(' e ');
    }
    function fmtPct(parte, todo, casas) {
      if (!todo) return '0%';
      return (100 * parte / todo).toLocaleString('pt-BR', {
        minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0,
      }) + '%';
    }
    function pc(v, base) { return base ? (100 * v / base).toFixed(3) + '%' : '0%'; }

    /* A medida da area: comeca no VALOR (o retrato do dinheiro); o
       alternador troca para cotas, com redesenho completo. */
    let metrica = 'valor';
    function medidaDe(x) { return metrica === 'valor' ? num(x.valor) : num(x.cotas); }
    function fmtMedida(x) { return metrica === 'valor' ? fmtCompacto(x.valor) : plural(x.cotas, 'cota', 'cotas'); }

    /** As duas linhas da caixa de detalhe de uma modalidade num grupo. */
    function linhasDe(m, g) {
      const l1 = plural(m.cotas, 'cota', 'cotas') + ' · ' + fmtMoeda(m.valor);
      const l2 = metrica === 'valor'
        ? fmtPct(num(m.valor), num(g.valor), 1) + ' do valor do ' + rotuloCurto(g)
          + ' · ' + fmtPct(num(m.valor), vTotal, 1) + ' do valor da Rede'
        : fmtPct(num(m.cotas), num(g.cotas), 1) + ' das cotas do ' + rotuloCurto(g)
          + ' · ' + fmtPct(num(m.cotas), cTotal, 1) + ' das cotas da Rede';
      return { l1: l1, l2: l2 };
    }
    /** As duas linhas da caixa de um grupo (instancia), com os destinos. */
    function linhasDoGrupo(g) {
      const dst = destinosDe(g);
      return {
        l1: plural(g.cotas, 'cota', 'cotas') + ' · ' + fmtMoeda(g.valor)
          + ' · ' + fmtPct(num(g.valor), vTotal, 1) + ' do valor da Rede',
        l2: dst ? 'Destino das cotas: ' + dst + '.' : '',
      };
    }
    function attrsInfo(selo, nome, cor, l1, l2) {
      return ' data-info data-selo="' + esc(selo) + '" data-nome="' + esc(nome) + '"'
        + (cor ? ' data-cor="' + esc(cor) + '"' : '')
        + ' data-l1="' + esc(l1) + '" data-l2="' + esc(l2) + '"';
    }

    /* ---------- As pecas fixas do painel ---------- */

    /* O destaque: a maior modalidade da Rede em reais, calculada do dado
       (com os numeros de 20/10/2026 da' "8 em cada 10 reais" para o
       doutorado sanduiche: R$ 21,19 mi de R$ 27,07 mi). */
    const topo = agregados.length ? agregados[0] : null;
    const parte10 = (topo && vTotal) ? Math.round(10 * num(topo.valor) / vTotal) : 0;
    const destinosRede = rede ? destinosDe(rede) : '';
    const destaque = topo ? {
      icone: 'fi-rr-coins',
      numero: fmtInt(parte10),
      unidade: ' em cada 10 reais',
      texto: 'das bolsas vão para ' + topo.nome.toLowerCase() + ': ' + fmtCompacto(topo.valor)
        + ' de ' + fmtCompacto(vTotal) + ', em ' + plural(topo.cotas, 'cota', 'cotas')
        + ' das ' + fmtInt(cTotal) + ' da Rede.'
        + (destinosRede ? ' Destino das cotas: ' + destinosRede + '.' : ''),
    } : null;

    /* A legenda das modalidades, com valor e cotas da Rede inteira: quem
       nao couber rotulado dentro de um retangulo esta nomeado aqui. */
    const legenda = '<ul class="mz-legenda" aria-label="Modalidades de bolsa, com o total da Rede">'
      + agregados.map(function (m) {
        return '<li><span class="mz-sw" style="background:' + fillDe(m.chave) + '" aria-hidden="true"></span>'
          + '<span class="mz-leg-nome">' + esc(m.nome) + '</span>'
          + '<span class="mz-leg-val">' + esc(fmtCompacto(m.valor)) + ' · ' + esc(plural(m.cotas, 'cota', 'cotas')) + '</span></li>';
      }).join('') + '</ul>';

    /* A tabela completa: o desenho nunca e o unico caminho ate um numero. */
    const tabela = '<details class="mz-detalhes"><summary>Ver a tabela: cotas, valores e destinos</summary>'
      + '<div class="mz-rolagem" tabindex="0" role="region" aria-label="Tabela de cotas, valores e destinos por instância, com rolagem horizontal">'
      + '<table class="mz-tabela">'
      + '<caption class="mz-sr">Cotas e valores de bolsa por instância e modalidade, com os destinos por instância, em reais</caption>'
      + '<thead><tr><th scope="col">Modalidade</th><th scope="col">Cotas</th><th scope="col">Valor</th></tr></thead><tbody>'
      + partes.map(function (g) {
        const curto = rotuloCurto(g);
        const dst = destinosDe(g);
        return '<tr class="mz-t-grupo"><th colspan="3" scope="colgroup">'
          + esc(curto === g.nome ? g.nome : curto + ' · ' + g.nome)
          + ' · ' + esc(plural(g.cotas, 'cota', 'cotas')) + ' · ' + esc(fmtCompacto(g.valor))
          + (dst ? ' · ' + esc(dst) : '') + '</th></tr>'
          + (g.modalidades || []).map(function (m) {
            return '<tr><th scope="row"><span class="mz-sw" style="background:' + fillDe(m.chave) + '" aria-hidden="true"></span>'
              + esc(m.nome) + '</th>'
              + '<td>' + esc(fmtInt(m.cotas)) + '</td><td>' + esc(fmtMoeda(m.valor)) + '</td></tr>';
          }).join('');
      }).join('')
      + '<tr class="mz-t-total"><th scope="row">' + esc(nomeRede) + '</th><td>' + esc(fmtInt(cTotal)) + '</td><td>' + esc(fmtMoeda(vTotal)) + '</td></tr>'
      + '</tbody></table></div></details>';

    const filtro = '<div class="ab-filtro" role="group" aria-label="Medida da área do mosaico">'
      + '<button type="button" class="ab-filtro-btn" data-metrica="valor" aria-pressed="true">Área por valor</button>'
      + '<button type="button" class="ab-filtro-btn" data-metrica="cotas" aria-pressed="false">Área por cotas</button>'
      + '</div>';

    const corpo = '<p class="ab-grafico-titulo" data-mz="titulo"></p>'
      + '<p class="mz-todo">O quadro inteiro é <b>' + esc(nomeRede) + '</b>: <b>' + esc(fmtCompacto(vTotal)) + '</b> em <b>'
      + esc(plural(cTotal, 'cota', 'cotas')) + '</b>, repartidos entre as instâncias abaixo.</p>'
      + legenda
      + '<div class="mz-caixa" data-mz="caixa" data-info-area></div>'
      + api.slotInfo('Passe o mouse, toque ou use Tab nos retângulos para ver cotas, valor e a parte de cada modalidade; Enter ou clique fixa a caixa, Esc fecha.')
      + tabela;

    raiz.innerHTML = api.painel({
      id: 'painel-bolsas', classe: 'ab-painel-largo', tag: 'Bolsas',
      icone: '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>',
      titulo: 'Para onde vão as bolsas?',
      medida: 'O mosaico da verba: a área de cada retângulo é o valor das cotas de bolsa; as regiões são as instâncias (Comitê Gestor e temas) e as cores, as modalidades.',
      filtroHtml: filtro,
      corpo: corpo,
      destaque: destaque,
      fonte: 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.',
    });

    const caixaEl = raiz.querySelector('[data-mz="caixa"]');
    const tituloEl = raiz.querySelector('[data-mz="titulo"]');
    const slotEl = raiz.querySelector('.ab-info-slot');
    const infoEl = slotEl ? slotEl.querySelector('.ab-info') : null;
    const dicaEl = slotEl ? slotEl.querySelector('.ab-info-dica') : null;

    /* ---------- A caixa de detalhe (fiacao propria, visual padrao) ----------
       Mesmo comportamento da caixa dos paineis (ligarCaixaInfo): hover ou
       foco mostram; clique, Enter ou espaco FIXAM; x, Esc ou clique fora
       fecham. Os ouvintes de documento sao ligados UMA vez; os dos itens,
       a cada redesenho (toggle ou mudanca de largura). */

    let fixa = null;
    let itens = [];

    function conteudo(f) {
      const selo = f.getAttribute('data-selo') || '';
      const nome = f.getAttribute('data-nome') || '';
      const l1 = f.getAttribute('data-l1') || '';
      const l2 = f.getAttribute('data-l2') || '';
      return '<div class="ab-info-cab"><span class="ab-info-selo mz-selo">' + esc(selo) + '</span>'
        + '<b>' + esc(nome) + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>'
        + (l1 ? '<p class="ab-info-linha"><b>' + esc(l1) + '</b></p>' : '')
        + (l2 ? '<p class="ab-info-linha">' + esc(l2) + '</p>' : '');
    }
    function mostrar(f) {
      if (!infoEl) return;
      itens.forEach(function (x) { x.classList.toggle('ab-ativa', x === f); });
      infoEl.innerHTML = conteudo(f);
      infoEl.style.borderLeftColor = f.getAttribute('data-cor') || '';
      infoEl.classList.toggle('ab-fixa', fixa === f);
      infoEl.hidden = false;
      if (dicaEl) dicaEl.hidden = true;
      infoEl.querySelector('.ab-info-fechar').addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }
    function fechar() {
      fixa = null;
      if (infoEl) { infoEl.hidden = true; infoEl.classList.remove('ab-fixa'); }
      if (dicaEl) dicaEl.hidden = false;
      itens.forEach(function (x) { x.classList.remove('ab-ativa'); });
    }
    function alternar(f) {
      if (fixa === f) { fechar(); return; }
      fixa = f;
      mostrar(f);
    }
    function wireItens() {
      itens = Array.prototype.slice.call(raiz.querySelectorAll('[data-info]'));
      itens.forEach(function (f) {
        f.addEventListener('mouseenter', function () { if (!fixa) mostrar(f); });
        f.addEventListener('mouseleave', function () { if (!fixa) fechar(); });
        f.addEventListener('focus', function () { if (!fixa) mostrar(f); });
        f.addEventListener('blur', function () { if (!fixa) fechar(); });
        f.addEventListener('click', function (e) { e.stopPropagation(); alternar(f); });
        /* Um <button> ja dispara click com Enter e espaco; o <g> do SVG
           nao: para ele a tecla chama a mesma funcao do clique. */
        if (f.tagName !== 'BUTTON') {
          f.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(f); }
          });
        }
      });
    }
    document.addEventListener('click', function (e) {
      if (fixa && caixaEl && !caixaEl.contains(e.target) && slotEl && !slotEl.contains(e.target)) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && infoEl && !infoEl.hidden) fechar();
    });

    /* ---------- O mosaico (SVG, telas largas) ---------- */

    /** Um retangulo de modalidade: foco proprio, rotulo direto se couber. */
    function tile(rc, g) {
      const m = rc.item.ref;
      const x = rc.x + DOBRA, y = rc.y + DOBRA;
      const w = Math.max(1.5, rc.w - 2 * DOBRA), h = Math.max(1.5, rc.h - 2 * DOBRA);
      const cor = corDe(m.chave), tinta = textoSobre(cor);
      const curto = rotuloCurto(g);
      const ls = linhasDe(m, g);
      const aria = curto + ', ' + m.nome + ': ' + ls.l1 + '; ' + ls.l2;
      /* O rotulo interno (nome + valor) so quando cabe com folga; senao o
         detalhe fica no hover/foco, na legenda e na tabela. */
      let textos = '';
      const valTxt = fmtMedida(m);
      const limite = w - 12;
      const nomeLinhas = quebrar(m.nome, limite, 11);
      if (nomeLinhas && medir(valTxt, 11.5) <= limite && h >= 6 + nomeLinhas.length * 13 + 15 + 6) {
        let ty = y + 16;
        nomeLinhas.forEach(function (ln) {
          textos += '<text class="mz-tx-nome" x="' + (x + 6).toFixed(1) + '" y="' + ty.toFixed(1) + '" fill="' + tinta + '">' + esc(ln) + '</text>';
          ty += 13;
        });
        textos += '<text class="mz-tx-val" x="' + (x + 6).toFixed(1) + '" y="' + (ty + 2).toFixed(1) + '" fill="' + tinta + '">' + esc(valTxt) + '</text>';
      }
      return '<g class="mz-no" tabindex="0" role="button" aria-label="' + esc(aria) + '"'
        + attrsInfo(curto, m.nome, cor, ls.l1, ls.l2) + '>'
        + '<rect class="mz-ret" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1)
        + '" height="' + h.toFixed(1) + '" rx="3" fill="' + fillDe(m.chave) + '"></rect>'
        + textos + '</g>';
    }

    function svgMosaico(W) {
      const H = Math.max(360, Math.min(540, Math.round(W * 0.62)));
      const comMedida = partes.filter(function (g) { return medidaDe(g) > 0; })
        .slice().sort(function (a, b) { return medidaDe(b) - medidaDe(a); });
      const regioes = squarify(comMedida.map(function (g) { return { v: medidaDe(g), ref: g }; }), 0, 0, W, H);
      let s = '';
      regioes.forEach(function (rg) {
        const g = rg.item.ref;
        const rx = rg.x + MEIO_VAO, ry = rg.y + MEIO_VAO;
        const rw = Math.max(0, rg.w - 2 * MEIO_VAO), rh = Math.max(0, rg.h - 2 * MEIO_VAO);
        if (rw < 8 || rh < 8) return;
        const curto = rotuloCurto(g);
        const lg = linhasDoGrupo(g);
        /* A faixa de titulo degrada sem cortar: nome + valor, so o nome,
           so a sigla, nada (o aria e a caixa carregam tudo). */
        const cheio = curto + ' · ' + fmtMedida(g);
        const rotuloFaixa = medir(cheio, 11.5) <= rw - 12 ? cheio
          : (medir(curto, 11.5) <= rw - 12 ? curto
            : (medir(siglaDe(g), 11.5) <= rw - 12 ? siglaDe(g) : ''));
        const ariaCab = curto + ', ' + g.nome + ': ' + lg.l1 + (lg.l2 ? '. ' + lg.l2 : '');
        s += '<g class="mz-regiao" role="group" aria-label="'
          + esc(curto + ', ' + g.nome + ': ' + plural(g.cotas, 'cota', 'cotas') + ', ' + fmtMoeda(g.valor)) + '">'
          + '<rect class="mz-moldura" x="' + rx.toFixed(1) + '" y="' + ry.toFixed(1) + '" width="' + rw.toFixed(1)
          + '" height="' + rh.toFixed(1) + '" rx="6"></rect>'
          + '<g class="mz-cab-g" tabindex="0" role="button" aria-label="' + esc(ariaCab) + '"'
          + attrsInfo(curto, g.nome, '', lg.l1, lg.l2) + '>'
          + '<rect class="mz-cab-hit" x="' + (rx + 1).toFixed(1) + '" y="' + (ry + 1).toFixed(1)
          + '" width="' + Math.max(0, rw - 2).toFixed(1) + '" height="' + (CAB - 2) + '" rx="5"></rect>'
          + (rotuloFaixa ? '<text class="mz-cab-txt" x="' + (rx + 6).toFixed(1) + '" y="' + (ry + 14).toFixed(1) + '">' + esc(rotuloFaixa) + '</text>' : '')
          + '</g>';
        const ix = rx + PAD, iy = ry + CAB, iw = rw - 2 * PAD, ih = rh - CAB - PAD;
        if (iw > 8 && ih > 8) {
          const mods = (g.modalidades || []).filter(function (m) { return medidaDe(m) > 0; })
            .slice().sort(function (a, b) { return medidaDe(b) - medidaDe(a); });
          squarify(mods.map(function (m) { return { v: medidaDe(m), ref: m }; }), ix, iy, iw, ih)
            .forEach(function (rc) { s += tile(rc, g); });
        }
        s += '</g>';
      });
      const ariaSvg = 'Mosaico das bolsas: a área de cada retângulo é proporcional '
        + (metrica === 'valor' ? 'ao valor aprovado em reais' : 'ao número de cotas') + '; '
        + plural(comMedida.length, 'instância subdividida', 'instâncias subdivididas') + ' por modalidade. ' + nomeRede + ': '
        + fmtCompacto(vTotal) + ' em ' + plural(cTotal, 'cota', 'cotas') + '.';
      return '<svg class="mz-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H
        + '" role="group" aria-label="' + esc(ariaSvg) + '">' + s + '</svg>';
    }

    /* ---------- As faixas empilhadas (tela estreita) ----------
       Uma faixa de 100% por instancia, subdividida por modalidade na
       mesma proporcao do mosaico, com os rotulos nas fichas abaixo:
       nada se perde ao encolher. */

    function htmlFaixas() {
      const comMedida = partes.filter(function (g) { return medidaDe(g) > 0; })
        .slice().sort(function (a, b) { return medidaDe(b) - medidaDe(a); });
      return '<ol class="mz-faixas" aria-label="' + esc('Instâncias, da maior para a menor '
        + (metrica === 'valor' ? 'em valor' : 'em cotas') + '; cada faixa é repartida por modalidade') + '">'
        + comMedida.map(function (g) {
          const curto = rotuloCurto(g);
          const total = medidaDe(g);
          const lg = linhasDoGrupo(g);
          const mods = (g.modalidades || []).filter(function (m) { return medidaDe(m) > 0; })
            .slice().sort(function (a, b) { return medidaDe(b) - medidaDe(a); });
          const ariaBarra = curto + ': ' + mods.map(function (m) {
            return m.nome + ' ' + fmtPct(medidaDe(m), total, 0);
          }).join(', ');
          const barra = '<div class="mz-faixa-barra" role="img" aria-label="' + esc(ariaBarra) + '">'
            + mods.map(function (m) {
              return '<span class="mz-faixa-seg" style="flex-basis:' + pc(medidaDe(m), total) + ';background:' + fillDe(m.chave)
                + '" title="' + esc(m.nome + ': ' + plural(m.cotas, 'cota', 'cotas') + ', ' + fmtMoeda(m.valor)) + '"></span>';
            }).join('') + '</div>';
          const fichas = '<ul class="mz-chips">' + mods.map(function (m) {
            const ls = linhasDe(m, g);
            return '<li><button type="button" class="mz-chip" aria-label="' + esc(curto + ', ' + m.nome + ': ' + ls.l1) + '"'
              + attrsInfo(curto, m.nome, corDe(m.chave), ls.l1, ls.l2) + '>'
              + '<span class="mz-sw" style="background:' + fillDe(m.chave) + '" aria-hidden="true"></span>'
              + '<span class="mz-chip-nome">' + esc(m.nome) + '</span>'
              + '<b class="mz-chip-val">' + esc(fmtMedida(m)) + '</b></button></li>';
          }).join('') + '</ul>';
          return '<li class="mz-faixa">'
            + '<button type="button" class="mz-faixa-cab" title="' + esc(g.nome) + '"'
            + attrsInfo(curto, g.nome, '', lg.l1, lg.l2) + '>'
            + '<span class="mz-faixa-rotulo">' + esc(curto) + '</span>'
            + (curto === g.nome ? '' : '<span class="mz-faixa-nome">' + esc(g.nome) + '</span>')
            + '<span class="mz-faixa-val">' + esc(fmtMedida(g)) + '</span>'
            + '</button>' + barra + fichas + '</li>';
        }).join('') + '</ol>';
    }

    /* ---------- Desenho e redesenho ---------- */

    let larguraAntes = -1;
    function desenhar() {
      if (!caixaEl) return;
      fechar();
      const W = caixaEl.clientWidth || 560;
      larguraAntes = W;
      if (tituloEl) {
        tituloEl.textContent = metrica === 'valor'
          ? 'Área proporcional ao valor aprovado, em reais'
          : 'Área proporcional ao número de cotas';
      }
      caixaEl.innerHTML = W < ESTREITO ? htmlFaixas() : svgMosaico(W);
      wireItens();
    }
    desenhar();

    raiz.querySelectorAll('.ab-filtro-btn[data-metrica]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nova = btn.getAttribute('data-metrica');
        if (nova === metrica) return;
        metrica = nova;
        raiz.querySelectorAll('.ab-filtro-btn[data-metrica]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        desenhar();
      });
    });

    /* A geometria e recalculada quando a largura real muda (como nas
       propostas do orcamento); o redesenho fecha a caixa antes. */
    const aoMudar = debounce(function () {
      if (!caixaEl) return;
      const w = caixaEl.clientWidth;
      if (w && w !== larguraAntes) desenhar();
    }, 120);
    if ('ResizeObserver' in window) {
      new ResizeObserver(aoMudar).observe(caixaEl);
    } else {
      window.addEventListener('resize', aoMudar);
    }
  };
})();
