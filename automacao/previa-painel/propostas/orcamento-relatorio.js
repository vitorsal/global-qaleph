/* orcamento-relatorio.js: proposta D, "Relatório", para a visualização do
   orçamento na abertura pública da rede (prévia local, 05/10/2026).

   Quatro cartões no mesmo idioma dos painéis "A Rede em números"
   (api.painel): a pergunta como título, a medida numa linha, o gráfico, o
   número de destaque com a leitura dele, e a fonte.
     1. Quanto a Rede tem?           o total e a composição por rubrica
     2. Para quem vai?               temas x Comitê Gestor, com os PPGs de cada tema
     3. Quando?                      colunas por exercício, empilhadas por rubrica
     4. Quem executa no Comitê?      barras por instituição, com as rubricas
   Tudo vem de `publico/resumo` (r); nada é lido de coleção. Gráficos em SVG
   e CSS, sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.relatorio; entra por
   ?orcamento=relatorio. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /** As rubricas na ordem em que aparecem em todo o cartão (custeio antes das bolsas). */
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

  function icone(nome) { return '<i class="fi ' + nome + '" aria-hidden="true"></i>'; }

  /** "seis instituições", "cinco associadas": a quantidade por extenso até dez. */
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

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['relatorio'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA, SERIE = api.SERIE_COR;
    raiz.classList.add('orc-relatorio');

    function pc(parte, todo) { return todo ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x, casas) {
      return num(x).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }) + '%';
    }
    /** "1.114.861,03": o valor sem o R$, para as tabelas (a legenda diz que é em reais). */
    function semRs(v) { return fmtMoeda(v).replace('R$ ', ''); }
    function swatch(cor) { return '<span class="orc-swatch" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function legenda(chaves) {
      return '<ul class="orc-legenda" aria-label="Legenda das rubricas">' + chaves.map(function (k) {
        return '<li>' + swatch(COR[k]) + esc(NOME[k]) + '</li>';
      }).join('') + '</ul>';
    }
    /** Primeiro e último ano com valor numa série; null quando ela é toda zero. */
    function periodo(valores) {
      const com = anos.filter(function (_, i) { return num((valores || [])[i]) > 0; });
      return com.length ? { de: com[0], ate: com[com.length - 1] } : null;
    }
    function textoPeriodo(p) { return p ? (p.de === p.ate ? String(p.de) : p.de + ' a ' + p.ate) : ''; }

    /* ---------- Os dados ---------- */
    const anos = r.anos || [];
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    const rubricas = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: NOME[k], total: l ? num(l.total) : 0, cor: COR[k] };
    });
    const totalTemas = num(resumo.total_temas);
    const comite = r.comite || {};
    const totalComite = num(comite.total);
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, papelIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = i.cor || '#999999'; papelIes[i.sigla] = i.papel; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ppgs = r.ppgs || [];
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g.chave === chave; }) || null; }
    const bolsasRede = grupo('rede');
    const bolsasComite = grupo('comite_gestor');

    // Por exercício: a soma das rubricas dos temas e das instituições do Comitê.
    const porAno = anos.map(function () {
      const o = { total: 0 };
      ORDEM.forEach(function (k) { o[k] = 0; });
      return o;
    });
    function somar(lista) {
      (lista || []).forEach(function (l) {
        if (!l || ORDEM.indexOf(l.rubrica) < 0) return;
        anos.forEach(function (_, i) {
          const v = num((l.valores || [])[i]);
          porAno[i][l.rubrica] += v;
          porAno[i].total += v;
        });
      });
    }
    temas.forEach(function (t) { somar(t.rubricas); });
    (comite.instituicoes || []).forEach(function (i) { somar(i.rubricas); });
    const maxAno = Math.max.apply(null, porAno.map(function (a) { return a.total; }).concat([1]));
    const iMax = porAno.findIndex(function (a) { return a.total === maxAno; });

    /* ============================================================
     * 1. Quanto a Rede tem?
     * ============================================================ */
    const custeio = rubricas.filter(function (x) { return x.chave !== 'bolsas'; }).reduce(function (s, x) { return s + x.total; }, 0);
    const bolsas = (rubricas.find(function (x) { return x.chave === 'bolsas'; }) || { total: 0 }).total;
    const descFaixa = 'Composição do orçamento por rubrica: ' + rubricas.map(function (x) {
      return x.nome + ', ' + fmtCompacto(x.total) + ' (' + fmtPct(pc(x.total, total)) + ')';
    }).join('; ') + '.';
    // "R$ 62,39" grande e "mi" pequeno; abaixo de um milhão, o compacto inteiro.
    const heroTxt = fmtCompacto(total);
    const heroMi = / mi$/.test(heroTxt);
    // Por destino: cada tema na cor dele (as mesmas do cartão "Para quem
    // vai?") e o Comitê Gestor em cinza; a legenda resume em duas linhas.
    const temasTot = temas.map(function (t, i) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      return { nome: (t.numero != null ? t.numero + '. ' : '') + t.tema, total: tot ? num(tot.total) : 0, cor: SERIE[i % SERIE.length] };
    });
    const descDestino = 'Composição do orçamento por destino: temas de pesquisa ' + fmtCompacto(totalTemas) + ' (' + fmtPct(pc(totalTemas, total)) + '), sendo '
      + temasTot.map(function (t) { return t.nome + ' ' + fmtCompacto(t.total); }).join(', ')
      + '; Comitê Gestor ' + fmtCompacto(totalComite) + ' (' + fmtPct(pc(totalComite, total)) + ').';
    const swatchTemas = '<span class="orc-swatch orc-swatch-multi" aria-hidden="true">' + temasTot.map(function (t) {
      return '<span style="background:' + esc(t.cor) + '"></span>';
    }).join('') + '</span>';
    const corpoQuanto = '<div class="orc-hero">'
      + '<span class="orc-hero-num">' + esc(heroMi ? heroTxt.slice(0, -3) : heroTxt) + (heroMi ? '<small>mi</small>' : '') + '</span>'
      + '<span class="orc-hero-sub">' + esc(fmtMoeda(total)) + ' aprovados para ' + esc(anos[0] + ' a ' + anos[anos.length - 1]) + '</span>'
      + '</div>'
      + '<p class="orc-faixa-rotulo">Por rubrica</p>'
      + '<div class="orc-faixa" role="img" aria-label="' + esc(descFaixa) + '">'
      + rubricas.map(function (x) {
        return '<span class="orc-faixa-seg" style="flex-basis:' + pc(x.total, total).toFixed(2) + '%;background:' + esc(x.cor) + '" title="' + esc(x.nome + ': ' + fmtMoeda(x.total)) + '"></span>';
      }).join('')
      + '</div>'
      + '<ul class="orc-legenda-lista">' + rubricas.map(function (x) {
        return '<li>' + swatch(x.cor)
          + '<span class="orc-leg-nome">' + esc(x.nome) + '</span>'
          + '<span class="orc-leg-val" title="' + esc(fmtMoeda(x.total)) + '">' + esc(fmtCompacto(x.total)) + '</span>'
          + '<span class="orc-leg-pct">' + esc(fmtPct(pc(x.total, total))) + '</span></li>';
      }).join('') + '</ul>'
      + '<p class="orc-faixa-rotulo">Por destino</p>'
      + '<div class="orc-faixa orc-faixa-fina" role="img" aria-label="' + esc(descDestino) + '">'
      + temasTot.map(function (t) {
        return '<span class="orc-faixa-seg" style="flex-basis:' + pc(t.total, total).toFixed(2) + '%;background:' + esc(t.cor) + '" title="' + esc(t.nome + ': ' + fmtMoeda(t.total)) + '"></span>';
      }).join('')
      + '<span class="orc-faixa-seg" style="flex-basis:' + pc(totalComite, total).toFixed(2) + '%;background:var(--mapa-detalhe)" title="' + esc('Comitê Gestor: ' + fmtMoeda(totalComite)) + '"></span>'
      + '</div>'
      + '<ul class="orc-legenda-lista">'
      + '<li>' + swatchTemas + '<span class="orc-leg-nome">Temas de pesquisa (' + temasTot.length + ')</span>'
      + '<span class="orc-leg-val" title="' + esc(fmtMoeda(totalTemas)) + '">' + esc(fmtCompacto(totalTemas)) + '</span>'
      + '<span class="orc-leg-pct">' + esc(fmtPct(pc(totalTemas, total))) + '</span></li>'
      + '<li>' + swatch('var(--mapa-detalhe)') + '<span class="orc-leg-nome">Comitê Gestor</span>'
      + '<span class="orc-leg-val" title="' + esc(fmtMoeda(totalComite)) + '">' + esc(fmtCompacto(totalComite)) + '</span>'
      + '<span class="orc-leg-pct">' + esc(fmtPct(pc(totalComite, total))) + '</span></li>'
      + '</ul>';
    const cartaoQuanto = api.painel({
      id: 'orc-quanto', tag: 'Orçamento', icone: icone('fi-rr-coins'),
      titulo: 'Quanto a Rede tem?',
      medida: 'O orçamento aprovado da Rede para ' + anos[0] + ' a ' + anos[anos.length - 1]
        + ', repartido nas quatro rubricas: missões de trabalho, ações institucionais, manutenção de projetos e bolsas.',
      corpo: corpoQuanto,
      destaque: {
        icone: 'fi-rr-graduation-cap', numero: fmtInt(Math.round(pc(bolsas, total))), unidade: '%',
        texto: 'do orçamento são bolsas: ' + fmtCompacto(bolsas)
          + (bolsasRede ? ', em ' + plural(bolsasRede.cotas, 'cota', 'cotas') : '')
          + '. O custeio (missões, ações e manutenção) soma ' + fmtCompacto(custeio) + '.',
      },
      fonte: 'Proposta aprovada da Rede no Edital CAPES-Global.edu: os temas somados ao Comitê Gestor, em reais.',
    });

    /* ============================================================
     * 2. Para quem vai? Temas x Comitê Gestor, com os PPGs de cada tema.
     * ============================================================ */
    const maxDestino = Math.max.apply(null, temas.map(function (t) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      return tot ? num(tot.total) : 0;
    }).concat([totalComite, 1]));

    function blocoIes(lista) {
      const porIes = {};
      lista.forEach(function (p) { (porIes[p.ies] = porIes[p.ies] || []).push(p); });
      const siglas = Object.keys(porIes).sort(function (a, b) {
        const oa = (ies.find(function (i) { return i.sigla === a; }) || { ordem: 99 }).ordem;
        const ob = (ies.find(function (i) { return i.sigla === b; }) || { ordem: 99 }).ordem;
        return num(oa) - num(ob);
      });
      return '<div class="orc-ies-grade">' + siglas.map(function (sg) {
        const l = porIes[sg];
        return '<div class="orc-ies">'
          + '<div class="orc-ies-cab"><span class="orc-ponto" style="background:' + esc(corIes[sg] || '#999') + '" aria-hidden="true"></span>'
          + '<b>' + esc(sg) + '</b>' + (sg === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(l.length, 'PPG', 'PPGs')) + '</span></div>'
          + '<ul class="orc-ppgs">' + l.map(function (p) {
            const idx = ppgs.indexOf(p);
            const nc = corNota(p.nota);
            const selo = '<span class="orc-nota" style="background:' + nc.bg + ';color:' + nc.text + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
            const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg + '. Abre o orçamento do programa.';
            return '<li>' + (p.orcamento && idx >= 0
              ? '<button type="button" class="orc-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
              : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>')
              + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }

    function linhaDestino(o) {
      return '<li class="orc-destino">'
        + '<button type="button" class="orc-destino-cab" aria-expanded="false" aria-controls="' + o.id + '">'
        + '<span class="orc-selo" style="background:' + esc(o.cor) + ';color:' + esc(o.corTexto) + '" aria-hidden="true">' + esc(o.selo) + '</span>'
        + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(o.nome) + '</span>'
        + '<span class="orc-destino-meta">' + esc(o.meta) + '</span></span>'
        + '<span class="orc-destino-val">' + esc(fmtCompacto(o.total)) + '<small>' + esc(fmtPct(pc(o.total, total), 1)) + ' do total</small></span>'
        + CHEVRON
        + '<span class="orc-trilho"><span class="orc-fill" style="width:' + pc(o.total, maxDestino).toFixed(1) + '%;background:' + esc(o.cor) + '"></span></span>'
        + '</button>'
        + '<div class="orc-destino-corpo" id="' + o.id + '" style="border-left-color:' + esc(o.cor) + '" hidden>' + o.corpo + '</div>'
        + '</li>';
    }

    let maiorTema = null;
    const linhasTemas = temas.map(function (t, i) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      const valor = tot ? num(tot.total) : 0;
      if (!maiorTema || valor > maiorTema.valor) maiorTema = { tema: t.tema, valor: valor };
      const doTema = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const nIes = {};
      doTema.forEach(function (p) { nIes[p.ies] = true; });
      const g = grupo('tema-' + t.numero);
      const cor = SERIE[i % SERIE.length];
      const ficha = '<dl class="orc-ficha">'
        + (t.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(t.coordenador) + '</dd></div>' : '')
        + '<div><dt>Rubricas</dt><dd>' + ORDEM.map(function (k) {
          const l = linhaRubrica(t.rubricas, k);
          return l && num(l.total) ? '<span class="orc-chip">' + swatch(COR[k]) + esc(CURTO[k] + ' ' + fmtCompacto(l.total)) + '</span>' : '';
        }).filter(Boolean).join('') + '</dd></div>'
        + '<div><dt>Por exercício</dt><dd>' + anos.map(function (a, j) {
          const v = tot && tot.valores ? num(tot.valores[j]) : 0;
          return v ? '<span class="orc-chip"><b>' + esc(a) + '</b> ' + esc(fmtCompacto(v)) + '</span>' : '';
        }).filter(Boolean).join('') + '</dd></div>'
        + (g ? '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(g.valor)) + '</dd></div>' : '')
        + '</dl>';
      return linhaDestino({
        id: 'orc-tema-' + t.numero, selo: String(t.numero), cor: cor, corTexto: textoSobre(cor),
        nome: t.tema, total: valor,
        meta: plural(doTema.length, 'programa', 'programas') + ' em ' + plural(Object.keys(nIes).length, 'instituição', 'instituições')
          + (g ? ' · ' + plural(g.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
        corpo: ficha + blocoIes(doTema),
      });
    });
    // Os anos em que o Comitê Gestor tem valor: a soma dos totais das instituições.
    const comitePorAno = anos.map(function (_, i) {
      return (comite.instituicoes || []).reduce(function (s, inst) {
        const t = linhaRubrica(inst.rubricas, 'Total');
        return s + num(t && t.valores ? t.valores[i] : 0);
      }, 0);
    });
    const periodoComite = periodo(comitePorAno);
    const linhaComite = linhaDestino({
      id: 'orc-cg', selo: 'CG', cor: 'var(--mapa-detalhe)', corTexto: 'var(--color-bg)',
      nome: 'Comitê Gestor', total: totalComite,
      meta: plural((comite.instituicoes || []).length, 'instituição', 'instituições')
        + (bolsasComite ? ' · ' + plural(bolsasComite.cotas, 'cota de bolsa', 'cotas de bolsa') : '')
        + (periodoComite ? ' · ' + textoPeriodo(periodoComite) : ''),
      corpo: '<ul class="orc-cg-lista">' + (comite.instituicoes || []).map(function (inst) {
        const tot = linhaRubrica(inst.rubricas, 'Total');
        return '<li><span class="orc-ponto" style="background:' + esc(corIes[inst.ies] || '#999') + '" aria-hidden="true"></span>'
          + '<b>' + esc(inst.ies) + '</b><i>' + esc(inst.papel || '') + '</i><span>' + esc(fmtCompacto(tot ? tot.total : 0)) + '</span></li>';
      }).join('') + '</ul>'
        + '<p class="orc-leitura">A gestão da Rede: missões de trabalho e ações institucionais das seis instituições, e as bolsas da coordenadora. As rubricas por exercício estão no cartão "Quem executa no Comitê Gestor?".</p>',
    });
    const nIesRede = ies.length;
    const cartaoQuem = api.painel({
      id: 'orc-quem', tag: 'Temas e Comitê Gestor', icone: icone('fi-rr-sitemap'),
      titulo: 'Para quem vai?',
      medida: 'O orçamento entre os ' + extenso(temas.length, 'tema', 'temas') + ' de pesquisa e o Comitê Gestor. '
        + 'Cada tema abre os programas de pós-graduação que o compõem, por instituição; o nome do programa abre o orçamento dele.',
      corpo: '<ol class="orc-destinos">' + linhasTemas.join('') + linhaComite + '</ol>',
      destaque: {
        icone: 'fi-rr-sitemap', numero: fmtInt(Math.round(pc(totalTemas, total))), unidade: '%',
        texto: 'vão aos ' + extenso(temas.length, 'tema', 'temas') + ' de pesquisa: ' + fmtCompacto(totalTemas) + ' para '
          + plural(ppgs.length, 'programa', 'programas') + ' de ' + extenso(nIesRede, 'instituição', 'instituições')
          + '. O Comitê Gestor fica com ' + fmtPct(pc(totalComite, total)) + ' (' + fmtCompacto(totalComite) + ').'
          + (maiorTema ? ' O maior tema é ' + maiorTema.tema + ', ' + fmtCompacto(maiorTema.valor) + '.' : ''),
      },
      fonte: 'Valores por tema da proposta aprovada. Orçamento por programa: '
        + ((r.ppgs_orcamento && r.ppgs_orcamento.fonte) || 'rateio estimado') + '; o teto que vale é o do tema.',
    });

    /* ============================================================
     * 3. Quando? Colunas por exercício, empilhadas por rubrica.
     * ============================================================ */
    function caminhoTopo(x, y, w, h, raio) {
      const rr = Math.min(raio, w / 2, h);
      return 'M' + x.toFixed(1) + ',' + (y + h).toFixed(1)
        + ' V' + (y + rr).toFixed(1)
        + ' Q' + x.toFixed(1) + ',' + y.toFixed(1) + ' ' + (x + rr).toFixed(1) + ',' + y.toFixed(1)
        + ' H' + (x + w - rr).toFixed(1)
        + ' Q' + (x + w).toFixed(1) + ',' + y.toFixed(1) + ' ' + (x + w).toFixed(1) + ',' + (y + rr).toFixed(1)
        + ' V' + (y + h).toFixed(1) + ' Z';
    }
    function descAno(i) {
      return anos[i] + ': ' + fmtCompacto(porAno[i].total) + ' (' + ORDEM.filter(function (k) { return porAno[i][k] > 0; }).map(function (k) {
        return CURTO[k] + ' ' + fmtCompacto(porAno[i][k]);
      }).join(', ') + ')';
    }
    /** O gráfico, desenhado na largura real da caixa: o texto fica em pixel de verdade. */
    function svgColunas(W) {
      const estreito = W < 480;
      const H = estreito ? 220 : 250, topo = 30, base = 26, esq = 6, dir = 6;
      const n = anos.length || 1;
      const banda = (W - esq - dir) / n;
      const larg = Math.min(38, Math.max(22, Math.round(banda * 0.4)));
      const altura = H - topo - base;
      const escala = altura / maxAno;
      const y0 = topo + altura;
      let s = '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y0 + '" y2="' + y0 + '"></line>';
      anos.forEach(function (a, i) {
        const cx = esq + banda * i + banda / 2;
        const x = cx - larg / 2;
        const presentes = ORDEM.filter(function (k) { return porAno[i][k] > 0; });
        let y = y0, segs = '';
        presentes.forEach(function (k, j) {
          const h = porAno[i][k] * escala;
          const ehTopo = j === presentes.length - 1;
          const hv = Math.max(0, h - (ehTopo ? 0 : 2));
          const yTopo = y - h;
          const titulo = '<title>' + esc(a + ', ' + NOME[k] + ': ' + fmtMoeda(porAno[i][k])) + '</title>';
          if (hv >= 0.5) {
            segs += ehTopo
              ? '<path class="orc-seg" d="' + caminhoTopo(x, yTopo, larg, hv, 4) + '" fill="' + COR[k] + '">' + titulo + '</path>'
              : '<rect class="orc-seg" x="' + x.toFixed(1) + '" y="' + yTopo.toFixed(1) + '" width="' + larg + '" height="' + hv.toFixed(1) + '" fill="' + COR[k] + '">' + titulo + '</rect>';
          }
          y = yTopo;
        });
        const ehMax = i === iMax;
        const rotulo = estreito ? fmtCompacto(porAno[i].total).replace('R$ ', '') : fmtCompacto(porAno[i].total);
        s += '<g class="orc-col' + (ehMax ? ' orc-col-max' : '') + '" role="img" aria-label="' + esc(descAno(i)) + '">' + segs
          + '<text class="orc-col-val" x="' + cx.toFixed(1) + '" y="' + (y - 8).toFixed(1) + '" text-anchor="middle">' + esc(rotulo) + '</text>'
          + '<text class="orc-col-ano" x="' + cx.toFixed(1) + '" y="' + (y0 + 18) + '" text-anchor="middle">' + esc(a) + '</text>'
          + (ehMax ? '<line class="orc-col-marca" x1="' + (cx - 14).toFixed(1) + '" x2="' + (cx + 14).toFixed(1) + '" y1="' + (y0 + 24) + '" y2="' + (y0 + 24) + '"></line>' : '')
          + '</g>';
      });
      return '<svg class="orc-colunas" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group"'
        + ' aria-label="' + esc('Orçamento por exercício, empilhado por rubrica. ' + anos.map(function (_, i) { return descAno(i); }).join('; ') + '.') + '">'
        + s + '</svg>';
    }
    // A tabela com os exercícios nas linhas e as rubricas nas colunas: cabe
    // na metade da página sem rolar; no celular rola dentro do bloco.
    function tabelaExercicios(legendaTabela, chaves, valorDe, totalDe, totalGeral) {
      return '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">' + esc(legendaTabela) + '</caption>'
        + '<thead><tr><th scope="col">Exercício</th>' + chaves.map(function (k) { return '<th scope="col">' + swatch(COR[k]) + esc(CURTO[k]) + '</th>'; }).join('')
        + '<th scope="col">Total</th></tr></thead><tbody>'
        + anos.map(function (a, i) {
          return '<tr><th scope="row">' + esc(a) + '</th>' + chaves.map(function (k) { return '<td>' + esc(semRs(valorDe(k, i))) + '</td>'; }).join('')
            + '<td>' + esc(semRs(chaves.reduce(function (s2, k) { return s2 + num(valorDe(k, i)); }, 0))) + '</td></tr>';
        }).join('')
        + '<tr class="orc-total"><th scope="row">Total</th>' + chaves.map(function (k) { return '<td>' + esc(semRs(totalDe(k))) + '</td>'; }).join('')
        + '<td>' + esc(semRs(totalGeral)) + '</td></tr>'
        + '</tbody></table></div><p class="orc-leitura">Valores em reais.</p>';
    }
    const tabelaAnos = '<details class="orc-detalhes"><summary>Ver a tabela por exercício e rubrica</summary>'
      + tabelaExercicios('Orçamento da Rede por exercício e rubrica, em reais', ORDEM,
        function (k, i) { return porAno[i][k]; },
        function (k) { return porAno.reduce(function (s2, a) { return s2 + a[k]; }, 0); },
        total)
      + '</details>';
    const primeiroAnoTemas = anos.find(function (_, i) {
      return temas.some(function (t) { const tot = linhaRubrica(t.rubricas, 'Total'); return tot && num((tot.valores || [])[i]) > 0; });
    });
    const soComite = anos.filter(function (a) { return primeiroAnoTemas && a < primeiroAnoTemas; });
    const ultimo = anos.length - 1;
    const cartaoQuando = api.painel({
      id: 'orc-quando', tag: 'Exercícios', icone: icone('fi-rr-calendar'),
      titulo: 'Quando?',
      medida: 'O orçamento exercício a exercício, empilhado por rubrica.'
        + (soComite.length ? ' Em ' + soComite.join(' e ') + ' só o Comitê Gestor tem valor; os temas entram em ' + primeiroAnoTemas + '.' : ''),
      corpo: '<div class="orc-colunas-caixa" id="orc-colunas-caixa">' + svgColunas(560) + '</div>' + legenda(ORDEM) + tabelaAnos,
      destaque: {
        icone: 'fi-rr-chart-histogram', numero: String(anos[iMax] || ''), unidade: '',
        texto: 'é o exercício de maior valor: ' + fmtCompacto(maxAno) + ', ' + fmtPct(pc(maxAno, total)) + ' do total.'
          + (soComite.length ? ' ' + soComite[0] + ' é só o custeio do Comitê Gestor (' + fmtCompacto(porAno[0].total) + ').' : '')
          + (ultimo > 0 && ultimo !== iMax ? ' ' + anos[ultimo] + ' fecha com ' + fmtCompacto(porAno[ultimo].total) + '.' : ''),
      },
      fonte: 'Soma, por exercício, das rubricas dos temas e das instituições do Comitê Gestor na proposta aprovada.',
    });

    /* ============================================================
     * 4. Quem executa no Comitê Gestor? Barras por instituição.
     * ============================================================ */
    const RUB_COMITE = ['missoes_trabalho', 'acoes_institucionais', 'bolsas'];
    const insts = (comite.instituicoes || []).map(function (inst) {
      const tot = linhaRubrica(inst.rubricas, 'Total');
      const partes = {};
      RUB_COMITE.forEach(function (k) { const l = linhaRubrica(inst.rubricas, k); partes[k] = l ? num(l.total) : 0; });
      return { ies: inst.ies, papel: inst.papel, total: tot ? num(tot.total) : 0, partes: partes, rubricas: inst.rubricas || [] };
    }).sort(function (a, b) { return b.total - a.total; });
    const maxInst = Math.max.apply(null, insts.map(function (i) { return i.total; }).concat([1]));
    const linhasInst = insts.map(function (inst, idx) {
      const cor = corIes[inst.ies] || '#999999';
      const desc = inst.ies + ': ' + RUB_COMITE.filter(function (k) { return inst.partes[k] > 0; }).map(function (k) {
        return CURTO[k] + ' ' + fmtCompacto(inst.partes[k]);
      }).join(', ');
      const presentes = RUB_COMITE.filter(function (k) { return inst.partes[k] > 0; });
      const tabela = tabelaExercicios(inst.ies + ': rubricas do Comitê Gestor por exercício, em reais', presentes,
        function (k, i) { const l = linhaRubrica(inst.rubricas, k); return l ? (l.valores || [])[i] : 0; },
        function (k) { return inst.partes[k]; },
        inst.total);
      return '<li class="orc-inst">'
        + '<button type="button" class="orc-inst-cab" aria-expanded="false" aria-controls="orc-inst-' + idx + '">'
        + '<span class="orc-inst-cor" style="background:' + esc(cor) + '" aria-hidden="true"></span>'
        + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(inst.ies) + (inst.papel === 'coordenadora' ? ' <i>coordenadora</i>' : '') + '</span>'
        + '<span class="orc-destino-meta">' + esc(RUB_COMITE.filter(function (k) { return inst.partes[k] > 0; }).map(function (k) { return CURTO[k]; }).join(', ')) + '</span></span>'
        + '<span class="orc-destino-val">' + esc(fmtCompacto(inst.total)) + '<small>' + esc(fmtPct(pc(inst.total, totalComite))) + ' do Comitê</small></span>'
        + CHEVRON
        + '<span class="orc-pilha" role="img" aria-label="' + esc(desc) + '">'
        + RUB_COMITE.map(function (k) {
          const v = inst.partes[k];
          return v > 0 ? '<span class="orc-pilha-seg" style="width:' + pc(v, maxInst).toFixed(2) + '%;background:' + COR[k] + '" title="' + esc(NOME[k] + ': ' + fmtMoeda(v)) + '"></span>' : '';
        }).join('')
        + '</span>'
        + '</button>'
        + '<div class="orc-destino-corpo" id="orc-inst-' + idx + '" style="border-left-color:' + esc(cor) + '" hidden>' + tabela + '</div>'
        + '</li>';
    });
    const primeira = insts[0] || { ies: '', total: 0, partes: {} };
    const associadas = insts.filter(function (i) { return i.papel !== 'coordenadora'; });
    const minAssoc = associadas.length ? Math.min.apply(null, associadas.map(function (i) { return i.total; })) : 0;
    const maxAssoc = associadas.length ? Math.max.apply(null, associadas.map(function (i) { return i.total; })) : 0;
    const periodoCusteio = periodo((linhaRubrica((insts[0] || {}).rubricas, 'missoes_trabalho') || {}).valores);
    const periodoBolsas = periodo((linhaRubrica((insts.find(function (i) { return i.partes.bolsas > 0; }) || {}).rubricas, 'bolsas') || {}).valores);
    const cartaoComite = api.painel({
      id: 'orc-comite', tag: 'Comitê Gestor', icone: icone('fi-rr-building'),
      titulo: 'Quem executa no Comitê Gestor?',
      medida: 'O orçamento do Comitê Gestor por instituição: missões de trabalho e ações institucionais nas '
        + extenso(insts.length, 'instituição', 'instituições')
        + (periodoCusteio ? ' (' + textoPeriodo(periodoCusteio) + ')' : '')
        + ', e as bolsas, só da coordenadora' + (periodoBolsas ? ' (' + textoPeriodo(periodoBolsas) + ')' : '') + '.',
      corpo: legenda(RUB_COMITE) + '<ol class="orc-insts">' + linhasInst.join('') + '</ol>',
      destaque: {
        icone: 'fi-rr-flag', numero: fmtInt(Math.round(pc(primeira.total, totalComite))), unidade: '%',
        texto: 'do Comitê Gestor (' + fmtCompacto(totalComite) + ') fica com a ' + primeira.ies
          + (primeira.papel === 'coordenadora' ? ', a coordenadora' : '') + ': ' + fmtCompacto(primeira.total)
          + (primeira.partes.bolsas ? ', com todas as bolsas do Comitê (' + fmtCompacto(primeira.partes.bolsas)
            + (bolsasComite ? ', ' + plural(bolsasComite.cotas, 'cota', 'cotas') : '') + ')' : '')
          + '.' + (associadas.length ? ' As ' + extenso(associadas.length, 'associada tem', 'associadas têm')
            + (minAssoc === maxAssoc ? ' ' + fmtCompacto(minAssoc) : ' entre ' + fmtCompacto(minAssoc) + ' e ' + fmtCompacto(maxAssoc)) + ' cada.' : ''),
      },
      fonte: 'Rubricas do Comitê Gestor por instituição na proposta aprovada; abra uma instituição para ver os valores por exercício.',
    });

    /* ---------- Monta e liga ---------- */
    raiz.innerHTML = '<header class="orc-cab">'
      + '<h2 class="orc-cab-titulo">Orçamento da Rede</h2>'
      + '<p class="orc-cab-sub">A proposta aprovada em quatro perguntas: quanto, para quem, quando e quem executa no Comitê Gestor. Valores em reais.</p>'
      + '</header>'
      + cartaoQuanto + cartaoQuem + cartaoQuando + cartaoComite;

    // Abrir e fechar (temas, Comitê Gestor, instituições).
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
    // As colunas na largura real da caixa, e de novo quando ela muda.
    const caixa = raiz.querySelector('#orc-colunas-caixa');
    if (caixa) {
      let larguraAtual = 0;
      const redesenhar = function () {
        const w = Math.max(280, Math.floor(caixa.clientWidth || 0)) || 560;
        if (w === larguraAtual) return;
        larguraAtual = w;
        caixa.innerHTML = svgColunas(w);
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
