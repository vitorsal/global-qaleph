/* orcamento-linha.js: proposta E, "Linha do tempo", para a visualização do
   orçamento na abertura pública da rede (prévia local, 05/10/2026).

   O orçamento contado pelo tempo. Em cima, o número-herói (total e período)
   e a composição por rubrica numa faixa. No centro, um gráfico de áreas
   empilhadas em SVG, de 2026 a 2030: uma área por tema (SERIE_COR[0..3]) e
   uma para o Comitê Gestor (cinza), o total do exercício rotulado no topo de
   cada coluna, e, num painel próprio alinhado ao mesmo eixo, a linha do
   acumulado com o valor em cada ponto. Marcos discretos sob o eixo (só o
   Comitê Gestor; entram os temas; maior exercício; último exercício).
   Abaixo, os cinco exercícios como abas (botões com aria-pressed): a aba
   aberta detalha o ano em três blocos (por destino, Comitê Gestor por
   instituição e rubricas do ano). Por fim, os quatro temas e o Comitê Gestor
   em blocos expansíveis, com os PPGs por instituição (o nome abre o
   orçamento do programa).

   Tudo vem de `publico/resumo` (r); nada é lido de coleção. Gráficos em SVG
   e CSS, sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.linha; entra por
   ?orcamento=linha. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /** As rubricas na ordem em que aparecem (custeio antes das bolsas). */
  const ORDEM = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
  const NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const CURTO = { missoes_trabalho: 'Missões', acoes_institucionais: 'Ações', manutencao_projetos: 'Manutenção', bolsas: 'Bolsas' };
  const CHEVRON = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
    + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

  /** "quatro temas", "seis instituições": a quantidade por extenso até dez. */
  const EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const EXTENSO_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos, feminino) {
    const q = Number(n) || 0;
    const tabela = feminino ? EXTENSO_F : EXTENSO;
    return (q >= 0 && q <= 10 ? tabela[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }

  /** Texto branco ou tinta sobre uma cor de fundo, pela luminância. */
  function textoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return '#ffffff';
    const n = parseInt(m[1], 16);
    const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    return l > 0.6 ? '#1a1a1a' : '#ffffff';
  }

  /** O nome do tema encurtado para os rótulos do gráfico: "Equidade", "Ciência e Inovação". */
  function nomeCurto(nome) {
    let s = String(nome || '').split(',')[0].split(' para ')[0].trim();
    if (s.length > 22) s = s.split(' e ')[0].trim();
    return s;
  }

  /** Passo "redondo" das linhas de grade: 1, 2, 2,5 ou 5 vezes uma potência de dez. */
  function passoRedondo(max, alvo) {
    const bruto = Math.max(1, max / Math.max(1, alvo));
    const pot = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10));
    const f = bruto / pot;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
  }

  /** Largura estimada de um texto em SVG, para não deixar rótulo sair da caixa. */
  function larguraTexto(s, fonte) { return String(s).length * fonte * 0.58; }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['linha'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA, SERIE = api.SERIE_COR;
    raiz.classList.add('orc-linha');

    function pc(parte, todo) { return todo ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x, casas) {
      return num(x).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }) + '%';
    }
    /** "1.114.861,03": o valor sem o R$, para as tabelas (a legenda diz que é em reais). */
    function semRs(v) { return fmtMoeda(v).replace('R$ ', ''); }
    /** "R$ 16,62 mi", ou "16,62 mi" quando a tela é estreita. */
    function compacto(v, curto) { const s = fmtCompacto(v); return curto ? s.replace('R$ ', '') : s; }
    /** Rótulo de linha de grade: "R$ 5 mi", "R$ 2,5 mi", "R$ 500 mil". */
    function fmtEixo(v, curto) {
      const n = num(v);
      let s;
      if (n >= 1e6) s = (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
      else if (n >= 1e3) s = (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
      else s = fmtInt(n);
      return (curto ? '' : 'R$ ') + s;
    }
    function swatch(cor, extra) {
      return '<span class="orc-sw' + (extra ? ' ' + extra : '') + '"' + (cor ? ' style="background:' + esc(cor) + '"' : '') + ' aria-hidden="true"></span>';
    }

    /* ============================================================
     * Os dados
     * ============================================================ */
    const anos = r.anos || [];
    const n = anos.length;
    const periodoTxt = n ? (n === 1 ? String(anos[0]) : anos[0] + ' a ' + anos[n - 1]) : '';
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    const rubricas = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: NOME[k], total: l ? num(l.total) : 0, cor: COR[k] };
    });
    const totalTemas = num(resumo.total_temas);
    const comite = r.comite || {};
    const totalComite = num(comite.total);
    const insts = comite.instituicoes || [];
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, ordemIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = i.cor || '#999999'; ordemIes[i.sigla] = num(i.ordem) || 99; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ppgs = r.ppgs || [];
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g.chave === chave; }) || null; }
    const bolsasRede = grupo('rede');
    const bolsasComite = grupo('comite_gestor');

    /** Os valores por exercício da linha "Total" de uma lista de rubricas. */
    function valoresTotal(lista) {
      const t = linhaRubrica(lista, 'Total');
      return anos.map(function (_, i) { return num(t && t.valores ? t.valores[i] : 0); });
    }
    /** O valor de uma rubrica num exercício, numa lista de rubricas. */
    function valorEm(lista, k, i) {
      const l = linhaRubrica(lista, k);
      return num(l && l.valores ? l.valores[i] : 0);
    }

    // O Comitê Gestor por exercício: a soma das instituições.
    const instValores = insts.map(function (inst) { return valoresTotal(inst.rubricas); });
    const cgPorAno = anos.map(function (_, i) {
      return instValores.reduce(function (s, v) { return s + v[i]; }, 0);
    });

    // As séries do gráfico. `temasSerie` na ordem dos temas (1 a 4); a pilha
    // vai de baixo para cima: Comitê Gestor, tema 4, 3, 2, 1. Lida de cima
    // para baixo, a pilha mostra 1, 2, 3, 4 e o Comitê, a mesma ordem da legenda.
    const temasSerie = temas.map(function (t, i) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      const doTema = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      return {
        chave: 'tema-' + t.numero, numero: t.numero, tema: t, nome: t.tema,
        curto: (t.numero != null ? t.numero + '. ' : '') + nomeCurto(t.tema),
        cor: SERIE[i % SERIE.length], corTexto: textoSobre(SERIE[i % SERIE.length]),
        valores: valoresTotal(t.rubricas), total: tot ? num(tot.total) : 0,
        ppgs: doTema, bolsas: grupo('tema-' + t.numero),
      };
    });
    const cgSerie = { chave: 'cg', nome: 'Comitê Gestor', curto: 'Comitê Gestor', cor: null, valores: cgPorAno, total: totalComite, bolsas: bolsasComite };
    const legendaSeries = temasSerie.concat([cgSerie]);
    const pilha = [cgSerie].concat(temasSerie.slice().reverse());

    // Por exercício: total, temas, Comitê, rubricas e acumulado.
    const porAno = anos.map(function (a, i) {
      const o = { ano: a, i: i, total: 0, temas: 0, cg: cgPorAno[i], rubricas: {}, acumulado: 0 };
      ORDEM.forEach(function (k) { o.rubricas[k] = 0; });
      return o;
    });
    function somar(lista) {
      (lista || []).forEach(function (l) {
        if (!l || ORDEM.indexOf(l.rubrica) < 0) return;
        anos.forEach(function (_, i) {
          const v = num((l.valores || [])[i]);
          porAno[i].rubricas[l.rubrica] += v;
          porAno[i].total += v;
        });
      });
    }
    temas.forEach(function (t) { somar(t.rubricas); });
    insts.forEach(function (inst) { somar(inst.rubricas); });
    porAno.forEach(function (o, i) {
      o.temas = o.total - o.cg;
      o.acumulado = (i ? porAno[i - 1].acumulado : 0) + o.total;
    });
    const maxAno = Math.max.apply(null, porAno.map(function (o) { return o.total; }).concat([1]));
    const iMax = porAno.findIndex(function (o) { return o.total === maxAno; });
    const iPrimeiroTemas = porAno.findIndex(function (o) { return o.temas > 0; });
    const iUltimo = n - 1;
    const acumFinal = n ? porAno[n - 1].acumulado : 0;

    /** As rubricas do Comitê Gestor com valor num exercício. */
    function rubricasComiteEm(i) {
      return ORDEM.filter(function (k) {
        return insts.some(function (inst) { return valorEm(inst.rubricas, k, i) > 0; });
      });
    }
    /** Os marcos de um exercício, curtos, para o eixo do gráfico. */
    function marcos(i) {
      const m = [];
      if (porAno[i].total > 0 && porAno[i].temas === 0) m.push('só o Comitê Gestor');
      if (i === iPrimeiroTemas) m.push('entram os ' + extenso(temas.length, 'tema', 'temas'));
      if (i === iMax) m.push('maior exercício');
      if (i === iUltimo && n > 1) m.push('último exercício');
      return m;
    }
    /** A leitura de um exercício, em frases, para a aba. */
    function fraseAno(i) {
      const f = [];
      if (porAno[i].total > 0 && porAno[i].temas === 0) {
        f.push('Só o Comitê Gestor tem valor neste exercício' + (iPrimeiroTemas > i ? '; os temas entram em ' + anos[iPrimeiroTemas] : '') + '.');
      }
      if (i === iPrimeiroTemas) f.push('Primeiro exercício dos ' + extenso(temas.length, 'tema', 'temas') + ' de pesquisa.');
      if (i === iMax) f.push('O maior exercício da Rede.');
      if (i === iUltimo && n > 1) f.push('Último exercício da proposta.');
      const rc = rubricasComiteEm(i);
      if (rc.length === 1 && porAno[i].temas > 0) f.push('No Comitê Gestor restam só ' + NOME[rc[0]].toLowerCase() + '.');
      return f.join(' ');
    }

    /* ============================================================
     * 1. O número-herói e a composição por rubrica
     * ============================================================ */
    const heroTxt = fmtCompacto(total);
    const heroMi = / mi$/.test(heroTxt);
    const descFaixa = 'Composição do orçamento por rubrica: ' + rubricas.map(function (x) {
      return x.nome + ', ' + fmtCompacto(x.total) + ' (' + fmtPct(pc(x.total, total)) + ')';
    }).join('; ') + '.';
    const chipsBolsas = bolsasRede && Array.isArray(bolsasRede.modalidades) && bolsasRede.modalidades.length
      ? '<p class="orc-bolsas-txt">' + esc(plural(bolsasRede.cotas, 'cota de bolsa', 'cotas de bolsa')) + ': '
        + bolsasRede.modalidades.map(function (m) { return esc(fmtInt(m.cotas) + ' ' + String(m.nome || '').toLowerCase()); }).join(', ')
        + (Array.isArray(bolsasRede.destinos) && bolsasRede.destinos.length
          ? '. ' + bolsasRede.destinos.map(function (d) { return esc(fmtInt(d.cotas) + ' ' + String(d.nome || '').toLowerCase()); }).join(' e ')
          : '')
        + '.</p>'
      : '';
    const hero = '<div class="orc-hero">'
      + '<div class="orc-hero-esq">'
      + '<p class="orc-rotulo">Orçamento aprovado</p>'
      + '<p class="orc-hero-num"><span class="orc-hero-moeda">R$</span>' + esc(heroMi ? heroTxt.slice(3, -3) : heroTxt.slice(3)) + (heroMi ? '<span class="orc-hero-unid">mi</span>' : '') + '</p>'
      + '<p class="orc-hero-sub"><b>' + esc(fmtMoeda(total)) + '</b> em ' + esc(extenso(n, 'exercício', 'exercícios')) + ', ' + esc(periodoTxt)
      + ': ' + esc(fmtCompacto(totalTemas)) + ' para os ' + esc(extenso(temas.length, 'tema', 'temas')) + ' de pesquisa e '
      + esc(fmtCompacto(totalComite)) + ' para o Comitê Gestor.</p>'
      + '</div>'
      + '<div class="orc-hero-dir">'
      + '<p class="orc-rotulo">Por rubrica, ' + esc(periodoTxt) + '</p>'
      + '<div class="orc-faixa" role="img" aria-label="' + esc(descFaixa) + '">'
      + rubricas.map(function (x) {
        return '<span class="orc-faixa-seg" style="flex-basis:' + pc(x.total, total).toFixed(2) + '%;background:' + esc(x.cor) + '" title="' + esc(x.nome + ': ' + fmtMoeda(x.total)) + '"></span>';
      }).join('')
      + '</div>'
      + '<ul class="orc-faixa-legenda">' + rubricas.map(function (x) {
        return '<li>' + swatch(x.cor)
          + '<span class="orc-fl-nome">' + esc(x.nome) + '</span>'
          + '<span class="orc-fl-val" title="' + esc(fmtMoeda(x.total)) + '">' + esc(fmtCompacto(x.total)) + '</span>'
          + '<span class="orc-fl-pct">' + esc(fmtPct(pc(x.total, total), 1)) + '</span></li>';
      }).join('') + '</ul>'
      + chipsBolsas
      + '</div>'
      + '</div>';

    /* ============================================================
     * 2. O gráfico: áreas empilhadas por exercício e a linha do acumulado
     * ============================================================ */
    let sel = iPrimeiroTemas >= 0 ? iPrimeiroTemas : 0;
    let geo = null; // a geometria do último desenho (xs, W), para a dica

    function descAno(i) {
      const o = porAno[i];
      return anos[i] + ': ' + fmtCompacto(o.total) + ' (' + fmtPct(pc(o.total, total), 1) + ' do total); '
        + legendaSeries.map(function (s) { return s.curto + ' ' + fmtCompacto(s.valores[i]); }).join(', ')
        + '; acumulado ' + fmtCompacto(o.acumulado) + '.';
    }

    /** O gráfico, desenhado na largura real da caixa: o texto fica em pixel de verdade. */
    function svgLinha(W) {
      const estreito = W < 560;
      const comRotulos = W >= 760;
      const esq = estreito ? 38 : 58, dir = comRotulos ? 150 : 16;
      const topo = 30, hArea = estreito ? 190 : 250;
      const larg = W - esq - dir;
      const banda = n > 1 ? larg / (n - 1) : larg;
      const comMarcos = !estreito && banda >= 150;
      const eixo = 22 + (comMarcos ? 30 : 0);
      const vao = 22, rotAcum = 18, hAcum = estreito ? 70 : 90, rodape = 10;
      const y0 = topo + hArea;
      const yAcTopo = y0 + eixo + vao + rotAcum;
      const yAcBase = yAcTopo + hAcum;
      const H = yAcBase + rodape;
      const kY = hArea / maxAno;
      const kA = hAcum / (acumFinal || 1);
      const xs = anos.map(function (_, i) { return esq + (n > 1 ? banda * i : larg / 2); });
      const fsVal = estreito ? 10.5 : 11.5;
      function xClamp(x, texto, fonte) {
        const meio = larguraTexto(texto, fonte) / 2;
        return Math.max(meio + 2, Math.min(W - meio - 2, x));
      }
      function f1(v) { return v.toFixed(1); }

      // O topo da pilha em qualquer x (interpolação entre os exercícios), para
      // o rótulo do total não cair em cima da área que sobe ou desce ao lado.
      const yTopos = anos.map(function (_, i) { return y0 - porAno[i].total * kY; });
      function yTopoEm(x) {
        if (n < 2 || x <= xs[0]) return yTopos[0];
        if (x >= xs[n - 1]) return yTopos[n - 1];
        for (let j = 1; j < n; j++) {
          if (x <= xs[j]) {
            const t = (x - xs[j - 1]) / (xs[j] - xs[j - 1]);
            return yTopos[j - 1] + (yTopos[j] - yTopos[j - 1]) * t;
          }
        }
        return yTopos[n - 1];
      }
      /** O ponto mais alto da pilha (menor y) entre x1 e x2. */
      function yMaisAlto(x1, x2) {
        let m = Math.min(yTopoEm(x1), yTopoEm(x2));
        xs.forEach(function (x, j) { if (x > x1 && x < x2) m = Math.min(m, yTopos[j]); });
        return m;
      }
      /** Onde fica o rótulo do total de um exercício: centrado no ponto; nas
          pontas, deslocado para fora quando a pilha sobe ou desce por cima dele;
          e erguido se ainda assim a pilha invadir o texto. */
      function posRotuloColuna(i, rot) {
        const meio = larguraTexto(rot, fsVal) / 2;
        const yBase = yTopos[i] - 9;
        let cx = xs[i];
        if (yMaisAlto(cx - meio, cx + meio) < yBase + 1) {
          if (i === 0) cx = xs[i] - meio - 3;
          else if (i === n - 1) cx = xs[i] + meio + 3;
        }
        cx = Math.max(meio + 2, Math.min(W - meio - 2, cx));
        let y = yBase;
        const alto = yMaisAlto(cx - meio, cx + meio);
        if (alto < y + 1) y = alto - 4;
        return { x: cx, y: y };
      }

      let s = '';
      // Linhas de grade e rótulos do eixo dos valores.
      const passo = passoRedondo(maxAno, 4);
      for (let v = passo; v <= maxAno * 1.001; v += passo) {
        const y = y0 - v * kY;
        s += '<line class="orc-grade" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + f1(y) + '" y2="' + f1(y) + '"></line>'
          + '<text class="orc-tick" x="' + (esq - 6) + '" y="' + f1(y + 3.5) + '" text-anchor="end">' + esc(fmtEixo(v, estreito)) + '</text>';
      }
      s += '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y0 + '" y2="' + y0 + '"></line>';

      // As áreas, de baixo para cima.
      let base = anos.map(function () { return 0; });
      const centrosFim = [];
      pilha.forEach(function (sr) {
        const sup = anos.map(function (_, i) { return base[i] + sr.valores[i]; });
        const d = 'M' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - sup[i] * kY); }).join(' L')
          + ' L' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - base[i] * kY); }).reverse().join(' L') + ' Z';
        s += '<path class="orc-area' + (sr.cor ? '' : ' orc-area-cg') + '" d="' + d + '"' + (sr.cor ? ' fill="' + esc(sr.cor) + '"' : '') + '>'
          + '<title>' + esc(sr.nome + ': ' + fmtCompacto(sr.total) + ' em ' + periodoTxt) + '</title></path>';
        centrosFim.push({ sr: sr, y: y0 - ((base[n - 1] + sup[n - 1]) / 2) * kY });
        base = sup;
      });
      // O contorno do topo da pilha: a silhueta do exercício.
      s += '<path class="orc-topo" fill="none" d="M' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - porAno[i].total * kY); }).join(' L') + '"></path>';

      // A marca do exercício selecionado e a do apontado pelo mouse.
      s += '<line class="orc-hover-linha" x1="0" x2="0" y1="' + (topo - 6) + '" y2="' + yAcBase + '" visibility="hidden"></line>'
        + '<line class="orc-sel-linha" x1="' + f1(xs[sel]) + '" x2="' + f1(xs[sel]) + '" y1="' + (topo - 6) + '" y2="' + yAcBase + '"></line>';

      // O total de cada exercício no topo da coluna, e o ano no eixo.
      anos.forEach(function (a, i) {
        const rot = compacto(porAno[i].total, estreito);
        const pos = posRotuloColuna(i, rot);
        s += '<text class="orc-col-val' + (i === iMax ? ' orc-col-max' : '') + '" x="' + f1(pos.x) + '" y="' + f1(pos.y) + '" text-anchor="middle">' + esc(rot) + '</text>';
        s += '<line class="orc-eixo" x1="' + f1(xs[i]) + '" x2="' + f1(xs[i]) + '" y1="' + y0 + '" y2="' + (y0 + 4) + '"></line>';
        s += '<text class="orc-ano-rotulo' + (i === sel ? ' orc-sel' : '') + '" data-i="' + i + '" x="' + f1(xClamp(xs[i], String(a), 12)) + '" y="' + (y0 + 18) + '" text-anchor="middle">' + esc(a) + '</text>';
        if (comMarcos) {
          marcos(i).forEach(function (m, j) {
            s += '<text class="orc-marco" x="' + f1(xClamp(xs[i], m, 10.5)) + '" y="' + (y0 + 33 + j * 13) + '" text-anchor="middle">' + esc(m) + '</text>';
          });
        }
      });

      // Os rótulos diretos à direita, um por faixa, afastados quando se tocam.
      if (comRotulos) {
        centrosFim.sort(function (a, b) { return a.y - b.y; });
        for (let j = 1; j < centrosFim.length; j++) {
          if (centrosFim[j].y < centrosFim[j - 1].y + 15) centrosFim[j].y = centrosFim[j - 1].y + 15;
        }
        centrosFim.forEach(function (c) {
          s += '<rect class="orc-rot-chave' + (c.sr.cor ? '' : ' orc-area-cg') + '" x="' + (W - dir + 10) + '" y="' + f1(c.y - 2) + '" width="10" height="4" rx="2"' + (c.sr.cor ? ' fill="' + esc(c.sr.cor) + '"' : '') + '></rect>'
            + '<text class="orc-rot-dir" x="' + (W - dir + 25) + '" y="' + f1(c.y + 4) + '">' + esc(c.sr.curto) + '</text>';
        });
      }

      // O acumulado: painel próprio, mesmo eixo do tempo, escala própria.
      s += '<text class="orc-rotulo-svg" x="' + esq + '" y="' + (yAcTopo - 6) + '">Acumulado ao fim do exercício</text>';
      s += '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + yAcBase + '" y2="' + yAcBase + '"></line>';
      const pts = xs.map(function (x, i) { return f1(x) + ',' + f1(yAcBase - porAno[i].acumulado * kA); });
      s += '<path class="orc-acum-area" d="M' + f1(xs[0]) + ',' + yAcBase + ' L' + pts.join(' L') + ' L' + f1(xs[n - 1]) + ',' + yAcBase + ' Z"></path>';
      s += '<path class="orc-acum-linha" fill="none" d="M' + pts.join(' L') + '"></path>';
      anos.forEach(function (_, i) {
        const y = yAcBase - porAno[i].acumulado * kA;
        const rot = compacto(porAno[i].acumulado, estreito);
        s += '<circle class="orc-acum-ponto" cx="' + f1(xs[i]) + '" cy="' + f1(y) + '" r="4.5"></circle>'
          + '<text class="orc-acum-val' + (i === n - 1 ? ' orc-acum-fim' : '') + '" x="' + f1(xClamp(xs[i], rot, fsVal)) + '" y="' + f1(y - 10) + '" text-anchor="middle">' + esc(rot) + '</text>';
      });

      // A camada de toque: uma faixa por exercício, do topo ao acumulado.
      anos.forEach(function (_, i) {
        const x1 = i === 0 ? 0 : (xs[i - 1] + xs[i]) / 2;
        const x2 = i === n - 1 ? W : (xs[i] + xs[i + 1]) / 2;
        s += '<rect class="orc-hit" data-i="' + i + '" x="' + f1(x1) + '" y="' + (topo - 10) + '" width="' + f1(x2 - x1) + '" height="' + (yAcBase - topo + 10) + '" role="img" aria-label="' + esc(descAno(i)) + '"></rect>';
      });

      geo = { xs: xs, W: W };
      return '<svg class="orc-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group"'
        + ' aria-label="' + esc('Orçamento por exercício, empilhado por tema e Comitê Gestor, com o acumulado. ' + anos.map(function (_, i) { return descAno(i); }).join(' ')) + '">'
        + s + '</svg>';
    }

    const legenda = '<ul class="orc-legenda" aria-label="Legenda do gráfico">' + legendaSeries.map(function (sr) {
      return '<li>' + swatch(sr.cor, sr.cor ? '' : 'orc-sw-cg') + esc(sr.cor ? sr.numero + '. ' + sr.nome : sr.nome) + '</li>';
    }).join('') + '</ul>';

    // A leitura do gráfico em texto.
    let leitura = '';
    if (iPrimeiroTemas > 0) leitura += 'A Rede começa em ' + anos[0] + ' só com o Comitê Gestor, ' + fmtCompacto(porAno[0].total) + '. ';
    if (iPrimeiroTemas >= 0) {
      leitura += 'Os ' + extenso(temas.length, 'tema', 'temas') + ' entram em ' + anos[iPrimeiroTemas]
        + (iPrimeiroTemas === iMax ? ', o maior exercício: ' : '. O maior exercício é ' + anos[iMax] + ': ')
        + fmtCompacto(maxAno) + ', ' + fmtPct(pc(maxAno, total), 1) + ' do total. ';
    }
    if (n > 1) leitura += anos[iUltimo] + ' fecha com ' + fmtCompacto(porAno[iUltimo].total) + '; ao fim do período são ' + fmtCompacto(acumFinal) + '.';

    const tabelaGrafico = '<details class="orc-detalhes"><summary>Ver a tabela por exercício</summary>'
      + '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">Orçamento por exercício, por tema e Comitê Gestor, com o total e o acumulado, em reais</caption>'
      + '<thead><tr><th scope="col">Exercício</th>' + legendaSeries.map(function (sr) {
        return '<th scope="col">' + swatch(sr.cor, sr.cor ? '' : 'orc-sw-cg') + esc(sr.cor ? 'Tema ' + sr.numero : 'Comitê') + '</th>';
      }).join('') + '<th scope="col">Total</th><th scope="col">Acumulado</th></tr></thead><tbody>'
      + anos.map(function (a, i) {
        return '<tr><th scope="row">' + esc(a) + '</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.valores[i])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(porAno[i].total)) + '</td><td>' + esc(semRs(porAno[i].acumulado)) + '</td></tr>';
      }).join('')
      + '<tr class="orc-total"><th scope="row">Total</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.total)) + '</td>'; }).join('')
      + '<td>' + esc(semRs(total)) + '</td><td></td></tr>'
      + '</tbody></table></div><p class="orc-nota">Valores em reais.</p></details>';

    const grafico = '<section class="orc-secao orc-secao-grafico" aria-labelledby="orc-grafico-tit">'
      + '<div class="orc-secao-cab"><div><h3 class="orc-h3" id="orc-grafico-tit">Exercício a exercício</h3>'
      + '<p class="orc-secao-sub">Cada faixa é um destino do orçamento; a altura da pilha é o total do ano. Abaixo, quanto a Rede soma até o fim de cada exercício. Passe o mouse ou escolha o ano para ver o detalhe.</p></div>'
      + legenda + '</div>'
      + '<div class="orc-grafico-caixa" id="orc-grafico-caixa"><div class="orc-dica" id="orc-dica" hidden></div></div>'
      + '<p class="orc-leitura">' + esc(leitura) + '</p>'
      + tabelaGrafico
      + '</section>';

    /* ============================================================
     * 3. As abas por exercício
     * ============================================================ */
    function linhaValor(o) {
      return '<li class="orc-lin">'
        + '<span class="orc-lin-cab">' + swatch(o.cor, o.cor ? '' : 'orc-sw-cg')
        + '<span class="orc-lin-nome">' + esc(o.nome) + '</span>'
        + '<span class="orc-lin-val" title="' + esc(fmtMoeda(o.valor)) + '">' + esc(fmtCompacto(o.valor)) + '</span>'
        + '<span class="orc-lin-pct">' + esc(fmtPct(o.pct, 1)) + '</span></span>'
        + '<span class="orc-trilho"><span class="orc-fill' + (o.cor ? '' : ' orc-fill-cg') + '" style="width:' + o.largura.toFixed(1) + '%' + (o.cor ? ';background:' + esc(o.cor) : '') + '"></span></span>'
        + '</li>';
    }
    function tabelaComiteAno(i) {
      const presentes = rubricasComiteEm(i);
      const linhas = insts.map(function (inst, j) { return { inst: inst, total: instValores[j][i] }; }).filter(function (x) { return x.total > 0; });
      if (!linhas.length) return '<p class="orc-nota">O Comitê Gestor não tem valor neste exercício.</p>';
      const somas = {};
      presentes.forEach(function (k) { somas[k] = linhas.reduce(function (s, x) { return s + valorEm(x.inst.rubricas, k, i); }, 0); });
      return '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">' + esc('Comitê Gestor em ' + anos[i] + ', por instituição e rubrica, em reais') + '</caption>'
        + '<thead><tr><th scope="col">Instituição</th>' + presentes.map(function (k) { return '<th scope="col">' + swatch(COR[k]) + esc(CURTO[k]) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
        + linhas.map(function (x) {
          return '<tr><th scope="row"><span class="orc-ponto" style="background:' + esc(corIes[x.inst.ies] || '#999') + '" aria-hidden="true"></span>' + esc(x.inst.ies)
            + (x.inst.ies === coordenadora ? ' <i>coord.</i>' : '') + '</th>'
            + presentes.map(function (k) { return '<td>' + esc(semRs(valorEm(x.inst.rubricas, k, i))) + '</td>'; }).join('')
            + '<td>' + esc(semRs(x.total)) + '</td></tr>';
        }).join('')
        + '<tr class="orc-total"><th scope="row">Total</th>' + presentes.map(function (k) { return '<td>' + esc(semRs(somas[k])) + '</td>'; }).join('')
        + '<td>' + esc(semRs(porAno[i].cg)) + '</td></tr>'
        + '</tbody></table></div><p class="orc-nota">Valores em reais.</p>';
    }
    function painelAno(i) {
      const o = porAno[i];
      const maxDest = Math.max.apply(null, legendaSeries.map(function (sr) { return sr.valores[i]; }).concat([1]));
      const destinos = '<ul class="orc-lista">' + legendaSeries.map(function (sr) {
        return linhaValor({ nome: sr.cor ? sr.numero + '. ' + sr.nome : sr.nome, cor: sr.cor, valor: sr.valores[i], pct: pc(sr.valores[i], o.total), largura: pc(sr.valores[i], maxDest) });
      }).join('') + '</ul>'
        + '<p class="orc-nota">Temas de pesquisa: ' + esc(fmtCompacto(o.temas)) + ' (' + esc(fmtPct(pc(o.temas, o.total), 1)) + '). Comitê Gestor: ' + esc(fmtCompacto(o.cg)) + ' (' + esc(fmtPct(pc(o.cg, o.total), 1)) + ').</p>';
      const presentesRub = ORDEM.filter(function (k) { return o.rubricas[k] > 0; });
      const maxRub = Math.max.apply(null, presentesRub.map(function (k) { return o.rubricas[k]; }).concat([1]));
      const rubs = '<ul class="orc-lista">' + presentesRub.map(function (k) {
        return linhaValor({ nome: NOME[k], cor: COR[k], valor: o.rubricas[k], pct: pc(o.rubricas[k], o.total), largura: pc(o.rubricas[k], maxRub) });
      }).join('') + '</ul>';
      const frase = fraseAno(i);
      return '<div class="orc-ano" id="orc-ano-' + esc(anos[i]) + '"' + (i === sel ? '' : ' hidden') + '>'
        + '<p class="orc-ano-titulo"><b>' + esc(anos[i]) + '</b> <span class="orc-ano-total">' + esc(fmtMoeda(o.total)) + '</span>'
        + '<span class="orc-ano-meta">' + esc(fmtPct(pc(o.total, total), 1)) + ' do orçamento. Acumulado ao fim do exercício: ' + esc(fmtCompacto(o.acumulado)) + ' (' + esc(fmtPct(pc(o.acumulado, total))) + ').'
        + (frase ? ' ' + esc(frase) : '') + '</span></p>'
        + '<div class="orc-ano-grade">'
        + '<div class="orc-bloco"><h4 class="orc-h4">Por destino</h4>' + destinos + '</div>'
        + '<div class="orc-bloco"><h4 class="orc-h4">Comitê Gestor por instituição</h4>' + tabelaComiteAno(i) + '</div>'
        + '<div class="orc-bloco"><h4 class="orc-h4">Por rubrica</h4>' + rubs + '</div>'
        + '</div></div>';
    }
    const abas = '<div class="orc-abas" role="group" aria-label="Escolha o exercício">' + anos.map(function (a, i) {
      return '<button type="button" class="orc-aba" data-i="' + i + '" aria-pressed="' + (i === sel ? 'true' : 'false') + '" aria-controls="orc-ano-' + esc(a) + '">'
        + '<span class="orc-aba-ano">' + esc(a) + '</span>'
        + '<span class="orc-aba-val">' + esc(fmtCompacto(porAno[i].total)) + '</span>'
        + '<span class="orc-aba-pct">' + esc(fmtPct(pc(porAno[i].total, total), 1)) + ' do total</span>'
        + '</button>';
    }).join('') + '</div>';
    const secaoAbas = '<section class="orc-secao" aria-labelledby="orc-abas-tit">'
      + '<div class="orc-secao-cab"><div><h3 class="orc-h3" id="orc-abas-tit">O detalhe de cada exercício</h3>'
      + '<p class="orc-secao-sub">Para quem vai, quem executa no Comitê Gestor e em que rubricas, ano a ano.</p></div></div>'
      + abas + '<div class="orc-anos">' + anos.map(function (_, i) { return painelAno(i); }).join('') + '</div>'
      + '</section>';

    /* ============================================================
     * 4. Os temas e o Comitê Gestor, com os PPGs
     * ============================================================ */
    function miniBarras(valores, cor, rotulo) {
      const m = Math.max.apply(null, valores.concat([1]));
      return '<span class="orc-mini" role="img" aria-label="' + esc(rotulo) + '">' + valores.map(function (v, i) {
        return '<span class="orc-mini-b' + (cor ? '' : ' orc-mini-cg') + '" style="height:' + Math.max(v > 0 ? 2 : 0, (v / m) * 100).toFixed(0) + '%' + (cor ? ';background:' + esc(cor) : '') + '" title="' + esc(anos[i] + ': ' + fmtMoeda(v)) + '"></span>';
      }).join('') + '</span>';
    }
    function blocoIes(lista) {
      const porIes = {};
      lista.forEach(function (p) { (porIes[p.ies] = porIes[p.ies] || []).push(p); });
      const siglas = Object.keys(porIes).sort(function (a, b) { return (ordemIes[a] || 99) - (ordemIes[b] || 99); });
      return '<div class="orc-ies-grade">' + siglas.map(function (sg) {
        const l = porIes[sg];
        return '<div class="orc-ies">'
          + '<div class="orc-ies-cab"><span class="orc-ponto" style="background:' + esc(corIes[sg] || '#999') + '" aria-hidden="true"></span>'
          + '<b>' + esc(sg) + '</b>' + (sg === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(l.length, 'PPG', 'PPGs')) + '</span></div>'
          + '<ul class="orc-ppgs">' + l.map(function (p) {
            const idx = ppgs.indexOf(p);
            const nc = corNota(p.nota);
            const selo = '<span class="orc-nota-selo" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
            const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg + '. Abre o orçamento do programa.';
            return '<li>' + (p.orcamento && idx >= 0
              ? '<button type="button" class="orc-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
              : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>')
              + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }
    function blocoDestino(o) {
      return '<li class="orc-destino">'
        + '<button type="button" class="orc-destino-cab" aria-expanded="false" aria-controls="' + o.id + '">'
        + '<span class="orc-selo' + (o.cor ? '' : ' orc-selo-cg') + '"' + (o.cor ? ' style="background:' + esc(o.cor) + ';color:' + esc(o.corTexto) + '"' : '') + ' aria-hidden="true">' + esc(o.selo) + '</span>'
        + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(o.nome) + '</span>'
        + '<span class="orc-destino-meta">' + esc(o.meta) + '</span></span>'
        + miniBarras(o.valores, o.cor, o.nome + ' por exercício: ' + anos.map(function (a, i) { return a + ' ' + fmtCompacto(o.valores[i]); }).join(', '))
        + '<span class="orc-destino-val">' + esc(fmtCompacto(o.total)) + '<small>' + esc(fmtPct(pc(o.total, total), 1)) + ' do total</small></span>'
        + CHEVRON
        + '</button>'
        + '<div class="orc-destino-corpo" id="' + o.id + '"' + (o.cor ? ' style="border-left-color:' + esc(o.cor) + '"' : '') + ' hidden>' + o.corpo + '</div>'
        + '</li>';
    }
    const blocosTemas = temasSerie.map(function (sr) {
      const t = sr.tema;
      const nIes = {};
      sr.ppgs.forEach(function (p) { nIes[p.ies] = true; });
      const g = sr.bolsas;
      const ficha = '<dl class="orc-ficha">'
        + (t.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(t.coordenador) + '</dd></div>' : '')
        + '<div><dt>Rubricas</dt><dd>' + ORDEM.map(function (k) {
          const l = linhaRubrica(t.rubricas, k);
          return l && num(l.total) ? '<span class="orc-chip">' + swatch(COR[k]) + esc(CURTO[k] + ' ' + fmtCompacto(l.total)) + '</span>' : '';
        }).filter(Boolean).join('') + '</dd></div>'
        + '<div><dt>Por exercício</dt><dd>' + anos.map(function (a, j) {
          return sr.valores[j] ? '<span class="orc-chip"><b>' + esc(a) + '</b> ' + esc(fmtCompacto(sr.valores[j])) + '</span>' : '';
        }).filter(Boolean).join('') + '</dd></div>'
        + (g ? '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(g.valor))
          + (Array.isArray(g.modalidades) && g.modalidades.length ? ': ' + g.modalidades.map(function (m) { return esc(fmtInt(m.cotas) + ' ' + String(m.nome || '').toLowerCase()); }).join(', ') : '')
          + '</dd></div>' : '')
        + '</dl>';
      return blocoDestino({
        id: 'orc-tema-' + sr.numero, selo: String(sr.numero), cor: sr.cor, corTexto: sr.corTexto,
        nome: sr.nome, total: sr.total, valores: sr.valores,
        meta: plural(sr.ppgs.length, 'programa', 'programas') + ' em ' + plural(Object.keys(nIes).length, 'instituição', 'instituições')
          + (g ? ', ' + plural(g.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
        corpo: ficha + blocoIes(sr.ppgs),
      });
    });
    // O Comitê Gestor no período inteiro: a tabela por instituição e rubrica.
    const RUB_COMITE = ORDEM.filter(function (k) { return insts.some(function (inst) { const l = linhaRubrica(inst.rubricas, k); return l && num(l.total) > 0; }); });
    const anosComite = anos.filter(function (_, i) { return cgPorAno[i] > 0; });
    const tabelaComite = '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">' + esc('Comitê Gestor por instituição e rubrica, ' + periodoTxt + ', em reais') + '</caption>'
      + '<thead><tr><th scope="col">Instituição</th>' + RUB_COMITE.map(function (k) { return '<th scope="col">' + swatch(COR[k]) + esc(CURTO[k]) + '</th>'; }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
      + insts.map(function (inst) {
        const tot = linhaRubrica(inst.rubricas, 'Total');
        return '<tr><th scope="row"><span class="orc-ponto" style="background:' + esc(corIes[inst.ies] || '#999') + '" aria-hidden="true"></span>' + esc(inst.ies)
          + (inst.papel === 'coordenadora' ? ' <i>coordenadora</i>' : '') + '</th>'
          + RUB_COMITE.map(function (k) { const l = linhaRubrica(inst.rubricas, k); return '<td>' + esc(semRs(l ? l.total : 0)) + '</td>'; }).join('')
          + '<td>' + esc(semRs(tot ? tot.total : 0)) + '</td></tr>';
      }).join('')
      + '<tr class="orc-total"><th scope="row">Total</th>' + RUB_COMITE.map(function (k) {
        return '<td>' + esc(semRs(insts.reduce(function (s, inst) { const l = linhaRubrica(inst.rubricas, k); return s + num(l ? l.total : 0); }, 0))) + '</td>';
      }).join('') + '<td>' + esc(semRs(totalComite)) + '</td></tr>'
      + '</tbody></table></div><p class="orc-nota">Valores em reais, ' + esc(periodoTxt) + '. Os valores de cada exercício estão nas abas acima.</p>';
    const blocoComite = blocoDestino({
      id: 'orc-cg', selo: 'CG', cor: null, corTexto: null,
      nome: 'Comitê Gestor', total: totalComite, valores: cgPorAno,
      meta: plural(insts.length, 'instituição', 'instituições')
        + (anosComite.length ? ', ' + (anosComite.length === 1 ? anosComite[0] : anosComite[0] + ' a ' + anosComite[anosComite.length - 1]) : '')
        + (bolsasComite ? ', ' + plural(bolsasComite.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
      corpo: tabelaComite,
    });
    const secaoTemas = '<section class="orc-secao" aria-labelledby="orc-temas-tit">'
      + '<div class="orc-secao-cab"><div><h3 class="orc-h3" id="orc-temas-tit">Os temas e o Comitê Gestor, ' + esc(periodoTxt) + '</h3>'
      + '<p class="orc-secao-sub">Cada tema abre os programas de pós-graduação que o compõem, por instituição; o nome do programa abre o orçamento dele. As cinco barrinhas são o perfil do destino ao longo dos exercícios.</p></div></div>'
      + '<ol class="orc-destinos">' + blocosTemas.join('') + blocoComite + '</ol>'
      + '</section>';

    const fonte = '<p class="orc-fonte">Fonte: proposta aprovada da Rede no Edital CAPES-Global.edu, os temas somados ao Comitê Gestor, em reais. '
      + 'Orçamento por programa: ' + esc((r.ppgs_orcamento && r.ppgs_orcamento.fonte) || 'rateio estimado') + '.'
      + (r.ppgs_orcamento && r.ppgs_orcamento.nota ? ' ' + esc(r.ppgs_orcamento.nota) : '') + '</p>';

    /* ---------- Monta e liga ---------- */
    raiz.innerHTML = '<header class="orc-cab">'
      + '<p class="orc-cab-eyebrow">Orçamento da Rede</p>'
      + '<h2 class="orc-cab-titulo">Como o orçamento se distribui no tempo</h2>'
      + '</header>'
      + hero + grafico + secaoAbas + secaoTemas + fonte;

    // Abrir e fechar (temas, Comitê Gestor).
    raiz.querySelectorAll('button[aria-expanded][aria-controls]').forEach(function (b) {
      b.addEventListener('click', function () {
        const alvo = document.getElementById(b.getAttribute('aria-controls'));
        const aberto = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        if (alvo) alvo.hidden = aberto;
      });
    });
    // O nome do PPG abre a caixa do orçamento dele; o foco volta ao botão.
    raiz.querySelectorAll('.orc-ppg-btn[data-ppg]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = ppgs[Number(b.getAttribute('data-ppg'))];
        if (p) api.abrirPopupPpg(r, p, b);
      });
    });

    // As abas: uma aberta de cada vez; o gráfico acompanha.
    const caixa = raiz.querySelector('#orc-grafico-caixa');
    const dica = raiz.querySelector('#orc-dica');
    const botoesAba = Array.prototype.slice.call(raiz.querySelectorAll('.orc-aba'));
    function marcarNoGrafico() {
      if (!caixa || !geo) return;
      const linha = caixa.querySelector('.orc-sel-linha');
      if (linha) { linha.setAttribute('x1', geo.xs[sel].toFixed(1)); linha.setAttribute('x2', geo.xs[sel].toFixed(1)); }
      caixa.querySelectorAll('.orc-ano-rotulo').forEach(function (t) {
        t.classList.toggle('orc-sel', Number(t.getAttribute('data-i')) === sel);
      });
    }
    function selecionar(i) {
      if (i < 0 || i >= n) return;
      sel = i;
      botoesAba.forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-i')) === i ? 'true' : 'false'); });
      anos.forEach(function (a, j) { const p = document.getElementById('orc-ano-' + a); if (p) p.hidden = j !== i; });
      marcarNoGrafico();
    }
    botoesAba.forEach(function (b) {
      b.addEventListener('click', function () { selecionar(Number(b.getAttribute('data-i'))); });
    });

    // A dica do gráfico: ao apontar uma faixa; o clique escolhe o exercício.
    function mostrarDica(i) {
      if (!dica || !geo) return;
      const o = porAno[i];
      dica.innerHTML = '<p class="orc-dica-cab"><b>' + esc(anos[i]) + '</b> ' + esc(fmtCompacto(o.total)) + ' <span>' + esc(fmtPct(pc(o.total, total), 1)) + ' do total</span></p>'
        + '<ul>' + legendaSeries.map(function (sr) {
          return '<li>' + swatch(sr.cor, sr.cor ? '' : 'orc-sw-cg') + '<span>' + esc(sr.curto) + '</span><b>' + esc(fmtCompacto(sr.valores[i])) + '</b></li>';
        }).join('') + '</ul>'
        + '<p class="orc-dica-pe">Acumulado: <b>' + esc(fmtCompacto(o.acumulado)) + '</b></p>';
      const x = geo.xs[i];
      const esquerda = x > geo.W / 2;
      dica.classList.toggle('orc-dica-esq', esquerda);
      dica.style.left = (esquerda ? x - 14 : x + 14) + 'px';
      dica.hidden = false;
      const hl = caixa.querySelector('.orc-hover-linha');
      if (hl) { hl.setAttribute('x1', x.toFixed(1)); hl.setAttribute('x2', x.toFixed(1)); hl.setAttribute('visibility', i === sel ? 'hidden' : 'visible'); }
    }
    function esconderDica() {
      if (dica) dica.hidden = true;
      const hl = caixa && caixa.querySelector('.orc-hover-linha');
      if (hl) hl.setAttribute('visibility', 'hidden');
    }
    if (caixa) {
      caixa.addEventListener('mouseover', function (e) {
        const h = e.target && e.target.closest ? e.target.closest('.orc-hit') : null;
        if (h) mostrarDica(Number(h.getAttribute('data-i')));
      });
      caixa.addEventListener('mouseleave', esconderDica);
      caixa.addEventListener('click', function (e) {
        const h = e.target && e.target.closest ? e.target.closest('.orc-hit') : null;
        if (!h) return;
        selecionar(Number(h.getAttribute('data-i')));
        esconderDica();
        const b = botoesAba[sel];
        const menosMovimento = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (b && typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'nearest', behavior: menosMovimento ? 'auto' : 'smooth' });
      });

      // O gráfico na largura real da caixa, e de novo quando ela muda.
      let larguraAtual = 0;
      const redesenhar = function () {
        const w = Math.max(280, Math.floor(caixa.clientWidth || 0)) || 720;
        if (w === larguraAtual) return;
        larguraAtual = w;
        const svgAntigo = caixa.querySelector('svg');
        if (svgAntigo) svgAntigo.remove();
        caixa.insertAdjacentHTML('afterbegin', svgLinha(w));
        esconderDica();
      };
      redesenhar();
      if (typeof ResizeObserver === 'function') {
        new ResizeObserver(function () { redesenhar(); }).observe(caixa);
      } else {
        window.addEventListener('resize', redesenhar);
      }
    }
  };
})();
