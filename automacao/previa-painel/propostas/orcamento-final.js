/* orcamento-final.js: a versão FINAL da visualização do orçamento na abertura
   pública da rede (prévia local, 05/10/2026), montada sobre a recomendação
   dos juízes: o esqueleto da proposta D (quatro cartões no idioma dos
   painéis, api.painel) com duas peças enxertadas, o gráfico de áreas
   empilhadas da E no cartão "Quando?" e a fileira de fatos da G sob o
   número grande do cartão "Quanto a Rede tem?". O número grande segue a
   tipografia do herói da A.
     1. Quanto a Rede tem?            herói, quatro fatos, faixa por rubrica
     2. Para quem vai?                temas e Comitê Gestor, com os PPGs
     3. Quando?                       áreas empilhadas por exercício e o acumulado
     4. Quem executa no Comitê?       barras por instituição, tabela por exercício
   Em tela larga, duas colunas independentes (1 e 3 à esquerda, 2 e 4 à
   direita); no celular, 1, 2, 3, 4 empilhados.

   Os temas usam uma RAMPA da cor da rede (r.cor_primaria, quatro tons do
   escuro ao claro, com a variante para o tema escuro); o Comitê Gestor é
   cinza. As rubricas e as instituições seguem as cores já usadas na página.
   Percentuais inteiros, fechados em 100 pelo maior resto, os mesmos em
   todo cartão. Tudo vem de `publico/resumo` (r); nada é lido de coleção.
   Gráficos em SVG e CSS, sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.final; entra por
   ?orcamento=final. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /** As rubricas conhecidas, na ordem do relatório (custeio antes das bolsas).
      Uma rubrica fora desta lista entra no fim, com o nome que vier no dado. */
  const ORDEM_BASE = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
  const NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const CURTO = { missoes_trabalho: 'Missões', acoes_institucionais: 'Ações', manutencao_projetos: 'Manutenção', bolsas: 'Bolsas' };
  const CHEVRON = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
    + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  const DICA_ROLAGEM = '<p class="orc-rolagem-dica" hidden>Deslize a tabela para os lados para ver todas as colunas.</p>';

  function icone(nome) { return '<i class="fi ' + nome + '" aria-hidden="true"></i>'; }

  /** "quatro temas", "seis instituições": a quantidade por extenso até dez. */
  const EXTENSO_M = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const EXTENSO_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos, feminino) {
    const q = Math.round(Number(n)) || 0;
    const tabela = feminino ? EXTENSO_F : EXTENSO_M;
    return (q >= 0 && q <= 10 ? tabela[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }
  /** "a, b e c" */
  function listar(itens) { return itens.join(', ').replace(/, ([^,]*)$/, ' e $1'); }
  /** "No Brasil" vira "no Brasil": só a inicial baixa, para entrar no meio da frase. */
  function minuscula(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }

  /* ---------- Cor ---------- */
  function hexValido(hex) { return /^#?[0-9a-f]{6}$/i.test(String(hex || '').trim()); }
  function rgbDe(hex) {
    const n = parseInt(String(hex).trim().replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hexDe(rgb) {
    return '#' + rgb.map(function (c) { return Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0'); }).join('');
  }
  /** A cor misturada com outra (p de 0 a 1 da segunda). */
  function misturar(hex, hex2, p) {
    const a = rgbDe(hex), b = rgbDe(hex2);
    return hexDe(a.map(function (c, i) { return c + (b[i] - c) * p; }));
  }
  /** Luminância relativa (sRGB). */
  function luminancia(hex) {
    const c = rgbDe(hex).map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  /** Branco só quando contrasta 4,5:1 com o fundo; senão, quase-preto. */
  function tinta(hex) {
    return hexValido(hex) && (1.05 / (luminancia(hex) + 0.05)) >= 4.5 ? '#ffffff' : '#1a1a1a';
  }

  /** O nome do tema encurtado para rótulo: "Equidade", "Ciência e Inovação"; mais curto ainda quando se pede. */
  function nomeCurto(nome, maisCurto) {
    let s = String(nome || '').split(',')[0].split(' para ')[0].trim();
    if (s.length > 22) s = s.split(' e ')[0].trim();
    if (maisCurto && s.length > 16) s = s.split(' e ')[0].split(' ')[0].trim();
    return s;
  }
  /** Passo "redondo" das linhas de grade: 1, 2, 2,5 ou 5 vezes uma potência de dez. */
  function passoRedondo(max, alvo) {
    const bruto = Math.max(1, max / Math.max(1, alvo));
    const pot = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10));
    const f = bruto / pot;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
  }
  /** Largura estimada de um texto em SVG, para o rótulo não sair da caixa. */
  function larguraTexto(s, fonte) { return String(s).length * fonte * 0.58; }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['final'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA || {};
    r = r || {};
    raiz.classList.add('orc-final');

    /* ---------- Formatação ---------- */
    function pc(parte, todo) { return num(todo) ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x) { return fmtInt(Math.round(num(x))) + '%'; }
    /** Percentuais inteiros que fecham em 100 (maior resto) quando as partes somam o todo. */
    function pctInteiros(valores, todo) {
      const t = num(todo) || valores.reduce(function (s, v) { return s + num(v); }, 0);
      if (!t) return valores.map(function () { return 0; });
      const brutos = valores.map(function (v) { return (num(v) / t) * 100; });
      const soma = brutos.reduce(function (s, v) { return s + v; }, 0);
      const base = brutos.map(function (v) { return Math.floor(v); });
      if (Math.abs(soma - 100) > 0.5) return brutos.map(function (v) { return Math.round(v); });
      let resto = 100 - base.reduce(function (s, v) { return s + v; }, 0);
      const ordem = brutos.map(function (v, i) { return { i: i, f: v - base[i] }; }).sort(function (a, b) { return b.f - a.f; });
      for (let k = 0; k < ordem.length && resto > 0; k++, resto--) base[ordem[k].i] += 1;
      return base;
    }
    /** "1.114.861,03": o valor sem o R$, para as tabelas (a legenda diz que é em reais). */
    function semRs(v) { return fmtMoeda(v).replace('R$ ', ''); }
    /** "R$ 16,62 mi", ou "16,62 mi" quando a tela é estreita; "0" para o exercício sem valor. */
    function compacto(v, curto) { if (!num(v)) return '0'; const s = fmtCompacto(v); return curto ? s.replace('R$ ', '') : s; }
    /** Rótulo de linha de grade: "R$ 5 mi", "R$ 2,5 mi", "R$ 500 mil". */
    function fmtEixo(v, curto) {
      const n = num(v);
      let s;
      if (n >= 1e6) s = (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
      else if (n >= 1e3) s = (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
      else s = fmtInt(n);
      return (curto ? '' : 'R$ ') + s;
    }
    function swatch(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function swatchTom(classe) { return '<span class="orc-sw ' + classe + '" aria-hidden="true"></span>'; }
    function nomeRubrica(k) { return NOME[k] || String(k).replace(/_/g, ' '); }
    function curtoRubrica(k) { return CURTO[k] || nomeRubrica(k); }
    /** Primeiro e último ano com valor numa série; null quando ela é toda zero. */
    function periodo(valores) {
      const com = anos.filter(function (_, i) { return num((valores || [])[i]) > 0; });
      return com.length ? { de: com[0], ate: com[com.length - 1] } : null;
    }
    function textoPeriodo(p) { return p ? (p.de === p.ate ? String(p.de) : p.de + ' a ' + p.ate) : ''; }
    /** Os valores por exercício de uma rubrica numa lista; zeros quando a linha não existe. */
    function valoresDe(lista, chave) {
      const l = linhaRubrica(lista, chave);
      return anos.map(function (_, i) { return l ? num((l.valores || [])[i]) : 0; });
    }
    function somaDe(lista) { return (lista || []).reduce(function (s, v) { return s + num(v); }, 0); }

    /* ---------- Os dados ---------- */
    const anos = Array.isArray(r.anos) ? r.anos.map(function (a) { return num(a); }) : [];
    const n = anos.length;
    const periodoTxt = n ? (n === 1 ? String(anos[0]) : anos[0] + ' a ' + anos[n - 1]) : '';
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    // As rubricas: as conhecidas na ordem do relatório, e qualquer outra do resumo no fim.
    const ORDEM = ORDEM_BASE.slice();
    (resumo.rubricas || []).forEach(function (x) {
      if (x && x.rubrica && x.rubrica !== 'Total' && ORDEM.indexOf(x.rubrica) < 0) ORDEM.push(x.rubrica);
    });
    const rubricas = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: nomeRubrica(k), total: l ? num(l.total) : 0, cor: COR[k] || '#999999' };
    }).filter(function (x) { return x.total > 0; });
    const totalTemas = num(resumo.total_temas);
    const comite = r.comite || {};
    const insts = Array.isArray(comite.instituicoes) ? comite.instituicoes.filter(Boolean) : [];
    const totalComite = num(comite.total) || insts.reduce(function (s, inst) { const t = linhaRubrica(inst.rubricas, 'Total'); return s + num(t && t.total); }, 0);
    const temComite = insts.length > 0 || totalComite > 0;
    const ies = (Array.isArray(r.ies) ? r.ies : []).filter(Boolean).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, ordemIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = hexValido(i.cor) ? i.cor : '#999999'; ordemIes[i.sigla] = num(i.ordem) || 99; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const temas = (Array.isArray(r.temas) ? r.temas : []).filter(Boolean).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ppgs = Array.isArray(r.ppgs) ? r.ppgs.filter(Boolean) : [];
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g && g.chave === chave; }) || null; }
    const bolsasRede = grupo('rede');
    const bolsasComite = grupo('comite_gestor');

    // A rampa da cor da rede: quatro tons do escuro ao claro no papel claro;
    // no escuro, do claro ao escuro (o tema 1 continua o mais visível).
    const base = hexValido(r.cor_primaria) ? r.cor_primaria : '#2E7D32';
    const RAMPA_CLARO = [misturar(base, '#000000', 0.25), base, misturar(base, '#ffffff', 0.38), misturar(base, '#ffffff', 0.66)];
    const RAMPA_ESCURO = [misturar(base, '#ffffff', 0.6), misturar(base, '#ffffff', 0.4), misturar(base, '#ffffff', 0.2), base];
    RAMPA_CLARO.forEach(function (c, i) {
      raiz.style.setProperty('--orc-t' + (i + 1) + '-claro', c);
      raiz.style.setProperty('--orc-t' + (i + 1) + '-claro-ink', tinta(c));
      raiz.style.setProperty('--orc-t' + (i + 1) + '-escuro', RAMPA_ESCURO[i]);
      raiz.style.setProperty('--orc-t' + (i + 1) + '-escuro-ink', tinta(RAMPA_ESCURO[i]));
    });
    function tomDe(i) { return 'orc-tom-' + ((i % 4) + 1); }

    // Os temas, com número, tom, valores por exercício, PPGs e bolsas.
    const modTemas = temas.map(function (t, i) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      const numero = t.numero != null && num(t.numero) ? num(t.numero) : i + 1;
      const nome = String(t.tema || ('Tema ' + numero));
      const doTema = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const nIes = {};
      doTema.forEach(function (p) { nIes[p.ies] = true; });
      return {
        t: t, idx: i, numero: numero, nome: nome, tom: tomDe(i),
        curto: numero + '. ' + nomeCurto(nome), curtissimo: numero + '. ' + nomeCurto(nome, true),
        total: tot ? num(tot.total) : 0, valores: tot ? anos.map(function (_, j) { return num((tot.valores || [])[j]); }) : anos.map(function () { return 0; }),
        ppgs: doTema, nIes: Object.keys(nIes).length, bolsas: grupo('tema-' + numero),
      };
    });
    const instValores = insts.map(function (inst) { return valoresDe(inst.rubricas, 'Total'); });
    const cgPorAno = anos.map(function (_, i) { return instValores.reduce(function (s, v) { return s + v[i]; }, 0); });

    // As séries do gráfico e das linhas: os temas e, se houver, o Comitê Gestor.
    const series = modTemas.map(function (m) {
      return { chave: 'tema-' + m.idx, tom: m.tom, nome: m.nome, curto: m.curto, curtissimo: m.curtissimo, valores: m.valores, total: m.total, tema: m };
    });
    const cgSerie = temComite ? { chave: 'cg', tom: 'orc-tom-cg', nome: 'Comitê Gestor', curto: 'Comitê Gestor', curtissimo: 'Comitê Gestor', valores: cgPorAno, total: totalComite } : null;
    const legendaSeries = cgSerie ? series.concat([cgSerie]) : series;
    const pilha = (cgSerie ? [cgSerie] : []).concat(series.slice().reverse());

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
      o.temas = Math.max(0, o.total - o.cg);
      o.acumulado = (i ? porAno[i - 1].acumulado : 0) + o.total;
    });
    const maxAno = Math.max.apply(null, porAno.map(function (o) { return o.total; }).concat([0]));
    const iMax = maxAno > 0 ? porAno.findIndex(function (o) { return o.total === maxAno; }) : -1;
    const iPrimeiroTemas = porAno.findIndex(function (o) { return o.temas > 0; });
    const iUltimo = n - 1;
    const acumFinal = n ? porAno[n - 1].acumulado : 0;
    const pctAnos = pctInteiros(porAno.map(function (o) { return o.total; }), total);
    const soComite = porAno.filter(function (o) { return o.total > 0 && o.temas === 0; }).map(function (o) { return o.ano; });

    // Os percentuais inteiros, fechados em 100: rubricas; destinos (temas e Comitê).
    const pctRubricas = pctInteiros(rubricas.map(function (x) { return x.total; }), total);
    const destinosVals = modTemas.map(function (m) { return m.total; }).concat(cgSerie ? [totalComite] : []);
    const pctDestinos = pctInteiros(destinosVals, total);
    const pctComite = cgSerie ? pctDestinos[pctDestinos.length - 1] : 0;
    const pctTemas = modTemas.length ? pctDestinos.slice(0, modTemas.length).reduce(function (s, v) { return s + v; }, 0) : 0;

    /* ============================================================
     * 1. Quanto a Rede tem?  Herói (A), fatos (G), faixa por rubrica.
     * ============================================================ */
    const mHero = /^(R\$)\s(.+?)\s(mi|mil)$/.exec(fmtCompacto(total));
    const heroiNum = mHero
      ? '<span class="orc-hero-moeda">' + esc(mHero[1]) + '</span>' + esc(mHero[2]) + '<span class="orc-hero-unid">' + esc(mHero[3]) + '</span>'
      : esc(fmtCompacto(total));
    const exterior = bolsasRede ? (bolsasRede.destinos || []).find(function (d) { return d && d.chave === 'exterior'; }) : null;
    const fatos = [];
    if (modTemas.length) fatos.push({ rot: 'Temas de pesquisa', val: fmtPct(pctTemas), sub: fmtCompacto(totalTemas) });
    if (cgSerie) fatos.push({ rot: 'Comitê Gestor', val: fmtPct(pctComite), sub: fmtCompacto(totalComite) });
    if (ppgs.length) fatos.push({ rot: 'Programas', val: fmtInt(ppgs.length), sub: ies.length ? 'em ' + extenso(ies.length, 'instituição', 'instituições', true) : '' });
    if (bolsasRede && num(bolsasRede.cotas)) fatos.push({ rot: 'Cotas de bolsa', val: fmtInt(bolsasRede.cotas), sub: exterior && num(exterior.cotas) ? fmtInt(exterior.cotas) + ' no exterior' : (bolsasRede.modalidades || []).length ? 'em ' + plural(bolsasRede.modalidades.length, 'modalidade', 'modalidades') : '' });
    const fatosHtml = fatos.length ? '<dl class="orc-fatos">' + fatos.map(function (f) {
      return '<div><dt>' + esc(f.rot) + '</dt><dd>' + esc(f.val) + (f.sub ? '<small>' + esc(f.sub) + '</small>' : '') + '</dd></div>';
    }).join('') + '</dl>' : '';

    const descFaixa = 'Composição do orçamento por rubrica: ' + rubricas.map(function (x, i) {
      return x.nome + ', ' + fmtCompacto(x.total) + ' (' + fmtPct(pctRubricas[i]) + ')';
    }).join('; ') + '.';
    const faixa = rubricas.length ? '<p class="orc-rotulo">Por rubrica</p>'
      + '<div class="orc-faixa" id="orc-faixa" role="img" aria-label="' + esc(descFaixa) + '">'
      + rubricas.map(function (x, i) {
        return '<span class="orc-faixa-seg" style="flex-basis:' + pc(x.total, total).toFixed(2) + '%;background:' + esc(x.cor) + ';color:' + tinta(x.cor) + '" title="' + esc(x.nome + ': ' + fmtCompacto(x.total)) + '">'
          + '<span class="orc-faixa-rot">' + esc(fmtPct(pctRubricas[i])) + '</span></span>';
      }).join('')
      + '</div>'
      + '<ul class="orc-legenda-lista">' + rubricas.map(function (x, i) {
        return '<li>' + swatch(x.cor)
          + '<span class="orc-leg-nome">' + esc(x.nome) + '</span>'
          + '<span class="orc-leg-val">' + esc(fmtCompacto(x.total)) + '</span>'
          + '<span class="orc-leg-pct">' + esc(fmtPct(pctRubricas[i])) + '</span></li>';
      }).join('') + '</ul>'
      : '<p class="orc-leitura">A proposta não traz a composição por rubrica.</p>';

    const corpoQuanto = '<div class="orc-hero">'
      + '<p class="orc-hero-num">' + heroiNum + '</p>'
      + '<p class="orc-hero-sub">' + esc(fmtMoeda(total)) + (periodoTxt ? ' aprovados para ' + esc(periodoTxt) : ' aprovados') + '</p>'
      + '</div>'
      + fatosHtml
      + faixa;
    const bolsasRub = rubricas.find(function (x) { return x.chave === 'bolsas'; });
    const custeioRubs = rubricas.filter(function (x) { return x.chave !== 'bolsas'; });
    const custeio = custeioRubs.reduce(function (s, x) { return s + x.total; }, 0);
    const maiorRub = rubricas.slice().sort(function (a, b) { return b.total - a.total; })[0];
    const destaqueQuanto = bolsasRub
      ? {
        icone: 'fi-rr-graduation-cap', numero: fmtPct(pctRubricas[rubricas.indexOf(bolsasRub)]).replace('%', ''), unidade: '%',
        texto: 'do orçamento são bolsas: ' + fmtCompacto(bolsasRub.total)
          + (bolsasRede && num(bolsasRede.cotas) ? ', em ' + plural(bolsasRede.cotas, 'cota', 'cotas') : '')
          + (custeioRubs.length ? '. O custeio (' + listar(custeioRubs.map(function (x) { return minuscula(curtoRubrica(x.chave)); })) + ') soma ' + fmtCompacto(custeio) + '.' : '.'),
      }
      : maiorRub
        ? { icone: 'fi-rr-coins', numero: fmtPct(pctRubricas[rubricas.indexOf(maiorRub)]).replace('%', ''), unidade: '%', texto: 'do orçamento vão para ' + minuscula(maiorRub.nome) + ': ' + fmtCompacto(maiorRub.total) + '.' }
        : { icone: 'fi-rr-coins', numero: fmtCompacto(total).replace(/^R\$ /, ''), unidade: '', texto: 'é o orçamento aprovado da Rede.' };
    const cartaoQuanto = api.painel({
      id: 'orc-quanto', classe: 'orc-cartao orc-c1', tag: 'Orçamento', icone: icone('fi-rr-coins'),
      titulo: 'Quanto a Rede tem?',
      medida: 'O orçamento aprovado da Rede' + (periodoTxt ? ' para ' + periodoTxt : '')
        + (rubricas.length ? ', repartido em ' + extenso(rubricas.length, 'rubrica', 'rubricas', true) + ': ' + listar(rubricas.map(function (x) { return minuscula(x.nome); })) + '.' : '.'),
      corpo: corpoQuanto,
      destaque: destaqueQuanto,
      fonte: 'Proposta aprovada da Rede no Edital CAPES-Global.edu: os temas somados ao Comitê Gestor, em reais.',
    });

    /* ============================================================
     * 2. Para quem vai?  Temas e Comitê Gestor, com os PPGs de cada tema.
     * ============================================================ */
    const maxDestino = Math.max.apply(null, destinosVals.concat([1]));
    function blocoIes(lista) {
      const porIes = {};
      lista.forEach(function (p) { (porIes[p.ies] = porIes[p.ies] || []).push(p); });
      const siglas = Object.keys(porIes).sort(function (a, b) { return (ordemIes[a] || 99) - (ordemIes[b] || 99); });
      if (!siglas.length) return '<p class="orc-leitura">Nenhum programa vinculado a este tema no resumo público.</p>';
      return '<div class="orc-ies-grade">' + siglas.map(function (sg) {
        const l = porIes[sg];
        return '<div class="orc-ies">'
          + '<div class="orc-ies-cab"><span class="orc-ponto" style="background:' + esc(corIes[sg] || '#999999') + '" aria-hidden="true"></span>'
          + '<b>' + esc(sg) + '</b>' + (sg === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(l.length, 'PPG', 'PPGs')) + '</span></div>'
          + '<ul class="orc-ppgs">' + l.map(function (p) {
            const idx = ppgs.indexOf(p);
            const nc = corNota(p.nota);
            const selo = '<span class="orc-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
            const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg + '. Abre o orçamento do programa.';
            return '<li>' + (p.orcamento && idx >= 0
              ? '<button type="button" class="orc-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
              : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>')
              + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }
    function fichaDe(o) {
      const rubs = ORDEM.map(function (k) {
        const v = somaDe(valoresDe(o.rubricas, k));
        return v > 0 ? '<span class="orc-chip">' + swatch(COR[k] || '#999999') + esc(curtoRubrica(k) + ' ' + fmtCompacto(v)) + '</span>' : '';
      }).filter(Boolean).join('');
      const porEx = anos.map(function (a, j) {
        return o.valores[j] > 0 ? '<span class="orc-chip"><b>' + esc(a) + '</b> ' + esc(fmtCompacto(o.valores[j])) + '</span>' : '';
      }).filter(Boolean).join('');
      const g = o.bolsas;
      return '<dl class="orc-ficha">'
        + (o.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(o.coordenador) + '</dd></div>' : '')
        + (rubs ? '<div><dt>Rubricas</dt><dd>' + rubs + '</dd></div>' : '')
        + (porEx ? '<div><dt>Por exercício</dt><dd>' + porEx + '</dd></div>' : '')
        + (g && num(g.cotas) ? '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas') + (num(g.valor) ? ', ' + fmtCompacto(g.valor) : '')
          + ((g.modalidades || []).length ? ': ' + g.modalidades.map(function (m) { return fmtInt(m.cotas) + ' ' + minuscula(m.nome || m.chave); }).join(', ') : '')
          + ((g.destinos || []).length ? '; ' + g.destinos.map(function (d) { return fmtInt(d.cotas) + ' ' + minuscula(d.nome || d.chave); }).join(' e ') : '')) + '</dd></div>' : '')
        + '</dl>';
    }
    function linhaDestino(o) {
      return '<li class="orc-destino">'
        + '<button type="button" class="orc-destino-cab" aria-expanded="false" aria-controls="' + o.id + '">'
        + '<span class="orc-selo ' + o.tom + '" aria-hidden="true">' + esc(o.selo) + '</span>'
        + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(o.nome) + '</span>'
        + '<span class="orc-destino-meta">' + esc(o.meta) + '</span></span>'
        + '<span class="orc-destino-val">' + esc(fmtCompacto(o.total)) + '<small>' + esc(fmtPct(o.pct)) + ' do total</small></span>'
        + CHEVRON
        + '<span class="orc-trilho"><span class="orc-fill ' + o.tom + '" style="width:' + pc(o.total, maxDestino).toFixed(1) + '%"></span></span>'
        + '</button>'
        + '<div class="orc-destino-corpo ' + o.tom + '" id="' + o.id + '" hidden>' + o.corpo + '</div>'
        + '</li>';
    }
    let maiorTema = null;
    const linhasTemas = modTemas.map(function (m, i) {
      if (!maiorTema || m.total > maiorTema.total) maiorTema = m;
      const g = m.bolsas;
      return linhaDestino({
        id: 'orc-tema-' + m.idx, selo: String(m.numero), tom: m.tom, nome: m.nome, total: m.total, pct: pctDestinos[i],
        meta: plural(m.ppgs.length, 'programa', 'programas') + ' em ' + plural(m.nIes, 'instituição', 'instituições')
          + (g && num(g.cotas) ? ' · ' + plural(g.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
        corpo: fichaDe({ rubricas: m.t.rubricas, valores: m.valores, bolsas: g, coordenador: m.t.coordenador }) + blocoIes(m.ppgs),
      });
    });
    const periodoComite = periodo(cgPorAno);
    // O Comitê Gestor: a mesma ficha dos temas (rubricas, exercícios, bolsas);
    // as instituições estão no cartão "Quem executa no Comitê Gestor?".
    const rubricasComite = ORDEM.map(function (k) {
      return { rubrica: k, valores: anos.map(function (_, i) { return insts.reduce(function (s, inst) { return s + valoresDe(inst.rubricas, k)[i]; }, 0); }) };
    });
    const linhaComite = cgSerie ? linhaDestino({
      id: 'orc-cg', selo: 'CG', tom: 'orc-tom-cg', nome: 'Comitê Gestor', total: totalComite, pct: pctComite,
      meta: plural(insts.length, 'instituição', 'instituições')
        + (bolsasComite && num(bolsasComite.cotas) ? ' · ' + plural(bolsasComite.cotas, 'cota de bolsa', 'cotas de bolsa') : '')
        + (periodoComite ? ' · ' + textoPeriodo(periodoComite) : ''),
      corpo: fichaDe({ rubricas: rubricasComite, valores: cgPorAno, bolsas: bolsasComite, coordenador: '' })
        + '<p class="orc-leitura">A gestão da Rede' + (insts.length ? ': ' + listar(insts.map(function (i) { return String(i.ies || ''); }).filter(Boolean)) : '') + '.</p>',
    }) : '';
    const corpoQuem = (linhasTemas.length || linhaComite)
      ? '<ol class="orc-destinos">' + linhasTemas.join('') + linhaComite + '</ol>'
      : '<p class="orc-leitura">A proposta não traz valores por tema.</p>';
    const destaqueQuem = modTemas.length
      ? {
        icone: 'fi-rr-sitemap', numero: fmtPct(pctTemas).replace('%', ''), unidade: '%',
        texto: 'vão aos ' + extenso(modTemas.length, 'tema', 'temas') + ' de pesquisa: ' + fmtCompacto(totalTemas)
          + (ppgs.length ? ' para ' + plural(ppgs.length, 'programa', 'programas') + (ies.length ? ' de ' + extenso(ies.length, 'instituição', 'instituições', true) : '') : '') + '.'
          + (cgSerie ? ' O Comitê Gestor fica com ' + fmtPct(pctComite) + ' (' + fmtCompacto(totalComite) + ').' : '')
          + (maiorTema && maiorTema.total > 0 ? ' O maior tema é ' + maiorTema.nome + ', ' + fmtCompacto(maiorTema.total) + '.' : ''),
      }
      : { icone: 'fi-rr-sitemap', numero: fmtPct(pctComite).replace('%', ''), unidade: '%', texto: 'do orçamento ficam com o Comitê Gestor: ' + fmtCompacto(totalComite) + '.' };
    const fontePpg = (r.ppgs_orcamento && r.ppgs_orcamento.fonte) ? String(r.ppgs_orcamento.fonte) : 'rateio estimado';
    const cartaoQuem = api.painel({
      id: 'orc-quem', classe: 'orc-cartao orc-c2', tag: 'Temas e Comitê Gestor', icone: icone('fi-rr-sitemap'),
      titulo: 'Para quem vai?',
      medida: 'O orçamento entre ' + (modTemas.length ? 'os ' + extenso(modTemas.length, 'tema', 'temas') + ' de pesquisa' : 'os temas') + (cgSerie ? ' e o Comitê Gestor' : '') + '. '
        + 'Toque num tema para ver os programas de pós-graduação que o compõem, por instituição; o nome do programa abre o orçamento dele.',
      corpo: corpoQuem,
      destaque: destaqueQuem,
      fonte: 'Valores por tema da proposta aprovada. Orçamento por programa: ' + fontePpg + '; o teto que vale é o do tema.',
    });

    /* ============================================================
     * 3. Quando?  Áreas empilhadas por exercício (E) e o acumulado.
     * ============================================================ */
    let comRotulosAtual = true;
    function svgArea(W) {
      const estreito = W < 480;
      const comRotulos = W >= 400;
      comRotulosAtual = comRotulos;
      const fsVal = estreito ? 11 : 11.5, fsRot = estreito ? 10.5 : 11.5, fsTick = 11;
      const rotulosDir = legendaSeries.map(function (sr) { return estreito ? sr.curtissimo : sr.curto; });
      const largRot = rotulosDir.reduce(function (m, s) { return Math.max(m, larguraTexto(s, fsRot)); }, 0);
      const esq = estreito ? 36 : 54;
      const dir = comRotulos ? Math.min(160, Math.ceil(largRot) + 26) : 12;
      const topo = 26, hArea = estreito ? 190 : (W >= 700 ? 240 : 210);
      const larg = Math.max(60, W - esq - dir);
      const banda = n > 1 ? larg / (n - 1) : larg;
      // Os marcos sob o eixo: todos quando há espaço; só "maior exercício"
      // (sob o ano em negrito) quando a banda é estreita.
      const comMarcos = W >= 700 && banda >= 120;
      const marcosCurtos = banda < 150;
      const soMarcoMax = !comMarcos && n > 1 && iMax >= 0 && banda >= 48;
      const linhasMarcos = comMarcos ? 2 : (soMarcoMax ? 1 : 0);
      const y0 = topo + hArea;
      const kY = hArea / (maxAno || 1);
      const xs = anos.map(function (_, i) { return esq + (n > 1 ? banda * i : larg / 2); });
      function f1(v) { return v.toFixed(1); }
      function xClamp(x, texto, fonte) {
        const meio = larguraTexto(texto, fonte) / 2;
        return Math.max(meio + 2, Math.min(W - meio - 2, x));
      }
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
      function yMaisAlto(x1, x2) {
        let m = Math.min(yTopoEm(x1), yTopoEm(x2));
        xs.forEach(function (x, j) { if (x > x1 && x < x2) m = Math.min(m, yTopos[j]); });
        return m;
      }
      /* Onde fica o rótulo do total de um exercício: centrado no ponto, dentro
         da área do gráfico; erguido se a pilha vizinha invadir o texto; e,
         quando o erguer o afastaria demais do ponto (um exercício pequeno
         ao lado de um grande), ele vai para baixo do eixo, sob o ano. */
      const rotulos = anos.map(function (_, i) {
        const rot = compacto(porAno[i].total, estreito);
        const meio = larguraTexto(rot, fsVal) / 2;
        const cx = Math.max(esq + meio, Math.min(W - meio - 2, xs[i]));
        let y = yTopos[i] - 9;
        const alto = yMaisAlto(cx - meio, cx + meio);
        if (alto < y + 1) y = alto - 4;
        const apertado = n > 1 && banda < meio * 2 + 8;
        if (apertado && i % 2 === 1) y -= 12;
        return { rot: rot, x: cx, y: y, abaixo: y < yTopos[i] - 34 };
      });
      const temAbaixo = rotulos.some(function (p) { return p.abaixo; });
      const eixo = 22 + (temAbaixo ? 14 : 0) + (linhasMarcos ? 4 + linhasMarcos * 13 : 0);
      const vao = 20, rotAcum = 18, hAcum = estreito ? 64 : 84, rodape = 10;
      const yAcTopo = y0 + eixo + vao + rotAcum;
      const yAcBase = yAcTopo + hAcum;
      const H = yAcBase + rodape;
      const kA = hAcum / (acumFinal || 1);

      let s = '';
      // Linhas de grade e os rótulos do eixo dos valores, com o zero.
      const passo = passoRedondo(maxAno || 1, 4);
      s += '<text class="orc-tick" x="' + (esq - 6) + '" y="' + (y0 + 3.5) + '" text-anchor="end">0</text>';
      for (let v = passo; v <= (maxAno || 1) * 1.001; v += passo) {
        const y = y0 - v * kY;
        s += '<line class="orc-grade" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + f1(y) + '" y2="' + f1(y) + '"></line>'
          + '<text class="orc-tick" x="' + (esq - 6) + '" y="' + f1(y + 3.5) + '" text-anchor="end">' + esc(fmtEixo(v, estreito)) + '</text>';
      }
      s += '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y0 + '" y2="' + y0 + '"></line>';

      // As áreas, de baixo para cima (Comitê Gestor, último tema, ..., tema 1).
      let baseV = anos.map(function () { return 0; });
      const centrosFim = [];
      pilha.forEach(function (sr) {
        const sup = anos.map(function (_, i) { return baseV[i] + sr.valores[i]; });
        const d = 'M' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - sup[i] * kY); }).join(' L')
          + ' L' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - baseV[i] * kY); }).reverse().join(' L') + ' Z';
        s += '<path class="orc-area ' + sr.tom + '" d="' + d + '"><title>' + esc(sr.nome + ': ' + fmtCompacto(sr.total) + (periodoTxt ? ' em ' + periodoTxt : '')) + '</title></path>';
        centrosFim.push({ sr: sr, y: y0 - ((baseV[n - 1] + sup[n - 1]) / 2) * kY });
        baseV = sup;
      });
      // O contorno do topo da pilha e os pontos: os valores são anuais.
      if (n > 1) s += '<path class="orc-topo" fill="none" d="M' + xs.map(function (x, i) { return f1(x) + ',' + f1(yTopos[i]); }).join(' L') + '"></path>';
      anos.forEach(function (_, i) {
        s += '<circle class="orc-ponto-ano' + (i === iMax ? ' orc-ponto-max' : '') + '" cx="' + f1(xs[i]) + '" cy="' + f1(yTopos[i]) + '" r="' + (i === iMax ? 4.5 : 3.5) + '"></circle>';
      });

      // O total de cada exercício, o ano no eixo, a marca do maior e os marcos.
      const yAbaixo = y0 + 18 + 14;
      anos.forEach(function (a, i) {
        const p = rotulos[i];
        // O exercício sem valor fica sem rótulo: o "0" do eixo já o diz.
        if (porAno[i].total > 0) {
          s += '<text class="orc-col-val' + (i === iMax ? ' orc-col-max' : '') + '" x="' + f1(p.abaixo ? xClamp(xs[i], p.rot, fsVal) : p.x) + '" y="' + f1(p.abaixo ? yAbaixo : p.y) + '" text-anchor="middle">' + esc(p.rot) + '</text>';
        }
        s += '<line class="orc-eixo" x1="' + f1(xs[i]) + '" x2="' + f1(xs[i]) + '" y1="' + y0 + '" y2="' + (y0 + 4) + '"></line>';
        s += '<text class="orc-ano-rotulo' + (i === iMax ? ' orc-ano-max' : '') + '" x="' + f1(xClamp(xs[i], String(a), 12.5)) + '" y="' + (y0 + 18) + '" text-anchor="middle">' + esc(a) + '</text>';
        if (i === iMax) s += '<line class="orc-marca-max" x1="' + f1(xs[i] - 14) + '" x2="' + f1(xs[i] + 14) + '" y1="' + (y0 + 23) + '" y2="' + (y0 + 23) + '"></line>';
        const lista = comMarcos ? marcos(i, marcosCurtos) : (soMarcoMax && i === iMax ? ['maior exercício'] : []);
        lista.forEach(function (m, j) {
          s += '<text class="orc-marco' + (i === iMax ? ' orc-marco-max' : '') + '" x="' + f1(xClamp(xs[i], m, 11)) + '" y="' + (y0 + 36 + (temAbaixo ? 14 : 0) + j * 13) + '" text-anchor="middle">' + esc(m) + '</text>';
        });
      });

      // Os rótulos diretos à direita, um por faixa, afastados quando se tocam
      // e erguidos se o conjunto passar do eixo.
      if (comRotulos && centrosFim.length) {
        const passoRot = estreito ? 14 : 15;
        centrosFim.sort(function (a, b) { return a.y - b.y; });
        for (let j = 1; j < centrosFim.length; j++) {
          if (centrosFim[j].y < centrosFim[j - 1].y + passoRot) centrosFim[j].y = centrosFim[j - 1].y + passoRot;
        }
        const sobra = centrosFim[centrosFim.length - 1].y - (y0 + 2);
        if (sobra > 0) centrosFim.forEach(function (c) { c.y -= sobra; });
        centrosFim.forEach(function (c) {
          s += '<rect class="orc-rot-chave ' + c.sr.tom + '" x="' + (W - dir + 9) + '" y="' + f1(c.y - 2) + '" width="10" height="4" rx="2"></rect>'
            + '<text class="orc-rot-dir" x="' + (W - dir + 23) + '" y="' + f1(c.y + 4) + '">' + esc(estreito ? c.sr.curtissimo : c.sr.curto) + '</text>';
        });
      }

      // O acumulado: painel próprio, mesmo eixo do tempo, escala própria, linha fina.
      s += '<text class="orc-rotulo-svg" x="' + esq + '" y="' + (yAcTopo - 6) + '">Acumulado ao fim do exercício</text>';
      s += '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + yAcBase + '" y2="' + yAcBase + '"></line>';
      const pts = xs.map(function (x, i) { return f1(x) + ',' + f1(yAcBase - porAno[i].acumulado * kA); });
      if (n > 1) {
        s += '<path class="orc-acum-area" d="M' + f1(xs[0]) + ',' + yAcBase + ' L' + pts.join(' L') + ' L' + f1(xs[n - 1]) + ',' + yAcBase + ' Z"></path>';
        s += '<path class="orc-acum-linha" fill="none" d="M' + pts.join(' L') + '"></path>';
      }
      anos.forEach(function (_, i) {
        const y = yAcBase - porAno[i].acumulado * kA;
        const fim = i === n - 1;
        const rot = fim && porAno[i].acumulado ? fmtCompacto(porAno[i].acumulado) : compacto(porAno[i].acumulado, estreito);
        const apertado = n > 1 && banda < larguraTexto(rot, fsVal) + 8;
        s += '<circle class="orc-acum-ponto" cx="' + f1(xs[i]) + '" cy="' + f1(y) + '" r="3.5"></circle>'
          + '<text class="orc-acum-val' + (fim ? ' orc-acum-fim' : '') + '" x="' + f1(xClamp(xs[i], rot, fsVal)) + '" y="' + f1(y - 9 - (apertado && i % 2 === 1 ? 12 : 0)) + '" text-anchor="middle">' + esc(rot) + '</text>';
      });

      const descricao = 'Orçamento por exercício, empilhado por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ', com o acumulado ao fim de cada ano: '
        + anos.map(function (a, i) { return a + ' ' + fmtCompacto(porAno[i].total); }).join(', ') + '. Os valores exatos estão na tabela abaixo.';
      return '<svg class="orc-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(descricao) + '">'
        + '<title>' + esc(descricao) + '</title>' + s + '</svg>';
    }
    /** Os marcos de um exercício, curtos, para baixo do eixo. */
    function marcos(i, curtos) {
      const m = [];
      if (porAno[i].total > 0 && porAno[i].temas === 0 && cgSerie) m.push('só o Comitê Gestor');
      if (i === iPrimeiroTemas && modTemas.length) m.push(curtos ? 'entram os temas' : 'entram os ' + extenso(modTemas.length, 'tema', 'temas'));
      if (i === iMax && n > 1) m.push('maior exercício');
      if (i === iUltimo && n > 1 && i !== iMax) m.push('último exercício');
      return m;
    }
    // A legenda em HTML (só quando o gráfico não tem os rótulos à direita).
    const legendaGrafico = '<ul class="orc-legenda" id="orc-legenda-grafico" aria-label="Legenda do gráfico">' + legendaSeries.map(function (sr) {
      return '<li>' + swatchTom(sr.tom) + esc(sr.curto) + '</li>';
    }).join('') + '</ul>';
    const tabelaGrafico = n ? '<details class="orc-detalhes"><summary>Ver a tabela por exercício</summary>'
      + '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">Orçamento por exercício, por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ', com o total e o acumulado, em reais</caption>'
      + '<thead><tr><th scope="col">Exercício</th>' + legendaSeries.map(function (sr) {
        return '<th scope="col">' + swatchTom(sr.tom) + esc(sr.curto) + '</th>';
      }).join('') + '<th scope="col">Total</th><th scope="col">Acumulado</th></tr></thead><tbody>'
      + anos.map(function (a, i) {
        return '<tr><th scope="row">' + esc(a) + '</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.valores[i])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(porAno[i].total)) + '</td><td>' + esc(semRs(porAno[i].acumulado)) + '</td></tr>';
      }).join('')
      + '<tr class="orc-total"><th scope="row">Total</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.total)) + '</td>'; }).join('')
      + '<td>' + esc(semRs(total)) + '</td><td></td></tr>'
      + '</tbody></table></div>' + DICA_ROLAGEM + '<p class="orc-leitura">Valores em reais.</p></details>' : '';
    const corpoQuando = n
      ? '<div class="orc-grafico-caixa" id="orc-grafico-caixa"></div>'
        + legendaGrafico
        + '<p class="orc-leitura">Os valores são anuais, marcados nos pontos; as áreas apenas ligam um exercício ao seguinte.</p>'
        + tabelaGrafico
      : '<p class="orc-leitura">A proposta não traz valores por exercício.</p>';
    const anoMax = iMax >= 0 ? anos[iMax] : null;
    const destaqueQuando = anoMax != null
      ? {
        icone: 'fi-rr-chart-histogram', numero: String(anoMax), unidade: '',
        texto: 'é o exercício de maior valor: ' + fmtCompacto(maxAno) + ', ' + fmtPct(pctAnos[iMax]) + ' do total.'
          + (soComite.length ? ' ' + (soComite.length === 1 ? soComite[0] + ' é' : listar(soComite.map(String)) + ' são') + ' só o custeio do Comitê Gestor (' + listar(soComite.map(function (a) { return fmtCompacto(porAno[anos.indexOf(a)].total); })) + ').' : '')
          + (iUltimo > 0 && iUltimo !== iMax && porAno[iUltimo].total > 0 ? ' ' + anos[iUltimo] + ' fecha com ' + fmtCompacto(porAno[iUltimo].total) + '.' : '')
          + (n > 1 && acumFinal > 0 ? ' Ao fim do período são ' + fmtCompacto(acumFinal) + '.' : ''),
      }
      : { icone: 'fi-rr-chart-histogram', numero: fmtInt(n), unidade: n === 1 ? ' exercício' : ' exercícios', texto: 'na proposta, sem valores por ano.' };
    const cartaoQuando = api.painel({
      id: 'orc-quando', classe: 'orc-cartao orc-c3', tag: 'Exercícios', icone: icone('fi-rr-calendar'),
      titulo: 'Quando?',
      medida: 'O orçamento exercício a exercício, empilhado por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ', e o acumulado ao fim de cada ano.'
        + (soComite.length && iPrimeiroTemas >= 0 ? ' Em ' + listar(soComite.map(String)) + ' só o Comitê Gestor tem valor; os temas entram em ' + anos[iPrimeiroTemas] + '.' : ''),
      corpo: corpoQuando,
      destaque: destaqueQuando,
      fonte: 'Soma, por exercício, das rubricas dos temas' + (cgSerie ? ' e das instituições do Comitê Gestor' : '') + ' na proposta aprovada.',
    });

    /* ============================================================
     * 4. Quem executa no Comitê Gestor?  Barras por instituição (D).
     * ============================================================ */
    let cartaoComite = '';
    if (insts.length) {
      const RUB_COMITE = ORDEM.filter(function (k) { return insts.some(function (inst) { return somaDe(valoresDe(inst.rubricas, k)) > 0; }); });
      const modInsts = insts.map(function (inst) {
        const partes = {};
        RUB_COMITE.forEach(function (k) { partes[k] = somaDe(valoresDe(inst.rubricas, k)); });
        const tot = linhaRubrica(inst.rubricas, 'Total');
        const totalInst = tot && num(tot.total) ? num(tot.total) : RUB_COMITE.reduce(function (s, k) { return s + partes[k]; }, 0);
        return { ies: String(inst.ies || ''), papel: inst.papel || '', total: totalInst, partes: partes, rubricas: inst.rubricas || [], presentes: RUB_COMITE.filter(function (k) { return partes[k] > 0; }) };
      }).sort(function (a, b) { return b.total - a.total; });
      const pctInsts = pctInteiros(modInsts.map(function (i) { return i.total; }), totalComite);
      const maxInst = Math.max.apply(null, modInsts.map(function (i) { return i.total; }).concat([1]));
      function tabelaInst(inst) {
        return '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">' + esc(inst.ies + ': rubricas do Comitê Gestor por exercício, em reais') + '</caption>'
          + '<thead><tr><th scope="col">Exercício</th>' + inst.presentes.map(function (k) { return '<th scope="col">' + swatch(COR[k] || '#999999') + esc(curtoRubrica(k)) + '</th>'; }).join('')
          + '<th scope="col">Total</th></tr></thead><tbody>'
          + anos.map(function (a, i) {
            const vs = inst.presentes.map(function (k) { return valoresDe(inst.rubricas, k)[i]; });
            return '<tr><th scope="row">' + esc(a) + '</th>' + vs.map(function (v) { return '<td>' + esc(semRs(v)) + '</td>'; }).join('')
              + '<td>' + esc(semRs(vs.reduce(function (s, v) { return s + v; }, 0))) + '</td></tr>';
          }).join('')
          + '<tr class="orc-total"><th scope="row">Total</th>' + inst.presentes.map(function (k) { return '<td>' + esc(semRs(inst.partes[k])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(inst.total)) + '</td></tr>'
          + '</tbody></table></div>' + DICA_ROLAGEM + '<p class="orc-leitura">Valores em reais.</p>';
      }
      const linhasInst = modInsts.map(function (inst, idx) {
        const cor = corIes[inst.ies] || '#999999';
        const desc = inst.ies + ': ' + (inst.presentes.length ? inst.presentes.map(function (k) { return curtoRubrica(k) + ' ' + fmtCompacto(inst.partes[k]); }).join(', ') : 'sem valor');
        return '<li class="orc-inst">'
          + '<button type="button" class="orc-inst-cab" aria-expanded="false" aria-controls="orc-inst-' + idx + '">'
          + '<span class="orc-inst-cor" style="background:' + esc(cor) + '" aria-hidden="true"></span>'
          + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(inst.ies) + (inst.papel === 'coordenadora' ? ' <i>coordenadora</i>' : '') + '</span>'
          + '<span class="orc-destino-meta">' + esc(inst.presentes.length ? inst.presentes.map(curtoRubrica).join(', ') : 'sem valor') + '</span></span>'
          + '<span class="orc-destino-val">' + esc(fmtCompacto(inst.total)) + '<small>' + esc(fmtPct(pctInsts[idx])) + ' do Comitê</small></span>'
          + CHEVRON
          + '<span class="orc-pilha" role="img" aria-label="' + esc(desc) + '">'
          + inst.presentes.map(function (k) {
            return '<span class="orc-pilha-seg" style="width:' + pc(inst.partes[k], maxInst).toFixed(2) + '%;background:' + esc(COR[k] || '#999999') + '" title="' + esc(nomeRubrica(k) + ': ' + fmtCompacto(inst.partes[k])) + '"></span>';
          }).join('')
          + '</span>'
          + '</button>'
          + '<div class="orc-destino-corpo" id="orc-inst-' + idx + '" style="border-left-color:' + esc(cor) + '" hidden>' + (n ? tabelaInst(inst) : '<p class="orc-leitura">Sem valores por exercício.</p>') + '</div>'
          + '</li>';
      });
      // A medida: cada rubrica, quem a tem e em que período, agrupadas quando coincidem.
      const faixas = [];
      RUB_COMITE.forEach(function (k) {
        const quem = modInsts.filter(function (i) { return i.partes[k] > 0; }).map(function (i) { return i.ies; });
        const per = textoPeriodo(periodo(anos.map(function (_, i) { return insts.reduce(function (s, inst) { return s + valoresDe(inst.rubricas, k)[i]; }, 0); })));
        const quemTxt = quem.length === modInsts.length ? 'nas ' + extenso(modInsts.length, 'instituição', 'instituições', true) : 'só ' + (quem.length === 1 ? 'da ' : 'de ') + listar(quem);
        const igual = faixas.find(function (f) { return f.per === per && f.quem === quemTxt; });
        if (igual) igual.nomes.push(minuscula(nomeRubrica(k))); else faixas.push({ per: per, quem: quemTxt, nomes: [minuscula(nomeRubrica(k))] });
      });
      const primeira = modInsts[0];
      const associadas = modInsts.filter(function (i) { return i.papel !== 'coordenadora'; });
      const minAssoc = associadas.length ? Math.min.apply(null, associadas.map(function (i) { return i.total; })) : 0;
      const maxAssoc = associadas.length ? Math.max.apply(null, associadas.map(function (i) { return i.total; })) : 0;
      const comBolsa = modInsts.filter(function (i) { return i.partes.bolsas > 0; });
      const bolsasPrimeira = primeira.partes.bolsas || 0;
      cartaoComite = api.painel({
        id: 'orc-comite', classe: 'orc-cartao orc-c4', tag: 'Comitê Gestor', icone: icone('fi-rr-building'),
        titulo: 'Quem executa no Comitê Gestor?',
        medida: 'O orçamento do Comitê Gestor por instituição' + (faixas.length ? ': ' + faixas.map(function (f) { return listar(f.nomes) + ' ' + f.quem + (f.per ? ' (' + f.per + ')' : ''); }).join('; ') + '.' : '.'),
        corpo: (RUB_COMITE.length ? '<ul class="orc-legenda" aria-label="Legenda das rubricas">' + RUB_COMITE.map(function (k) { return '<li>' + swatch(COR[k] || '#999999') + esc(nomeRubrica(k)) + '</li>'; }).join('') + '</ul>' : '')
          + '<ol class="orc-insts">' + linhasInst.join('') + '</ol>',
        destaque: {
          icone: 'fi-rr-flag', numero: fmtPct(pctInsts[0]).replace('%', ''), unidade: '%',
          texto: 'do Comitê Gestor (' + fmtCompacto(totalComite) + ') fica com a ' + primeira.ies
            + (primeira.papel === 'coordenadora' ? ', a coordenadora' : '') + ': ' + fmtCompacto(primeira.total)
            + (bolsasPrimeira > 0 ? ', ' + (comBolsa.length === 1 ? 'com todas as bolsas do Comitê' : 'com bolsas de') + ' ' + fmtCompacto(bolsasPrimeira)
              + (comBolsa.length === 1 && bolsasComite && num(bolsasComite.cotas) ? ' (' + plural(bolsasComite.cotas, 'cota', 'cotas') + ')' : '') : '')
            + '.' + (associadas.length ? ' ' + (associadas.length === 1 ? 'A associada tem' : 'As ' + extenso(associadas.length, 'associada tem', 'associadas têm', true))
              + (minAssoc === maxAssoc ? ' ' + fmtCompacto(minAssoc) : ' entre ' + fmtCompacto(minAssoc) + ' e ' + fmtCompacto(maxAssoc)) + (associadas.length === 1 ? '.' : ' cada.') : ''),
        },
        fonte: 'Rubricas do Comitê Gestor por instituição na proposta aprovada; toque numa instituição para ver os valores por exercício.',
      });
    }

    /* ---------- Monta e liga ---------- */
    raiz.innerHTML = '<header class="orc-cab">'
      + '<h2 class="orc-cab-titulo">Orçamento da Rede</h2>'
      + '<p class="orc-cab-sub">A proposta aprovada em quatro perguntas: quanto, para quem, quando e quem executa no Comitê Gestor.</p>'
      + '</header>'
      + '<div class="orc-colunas">'
      + '<div class="orc-col orc-col-esq">' + cartaoQuanto + cartaoQuando + '</div>'
      + '<div class="orc-col orc-col-dir">' + cartaoQuem + cartaoComite + '</div>'
      + '</div>';

    /** As tabelas que rolam de lado ganham a dica; as outras, não. */
    function medirRolagem() {
      raiz.querySelectorAll('.orc-rolagem').forEach(function (caixa) {
        const dica = caixa.nextElementSibling;
        if (!dica || !dica.classList.contains('orc-rolagem-dica')) return;
        dica.hidden = !(caixa.clientWidth > 0 && caixa.scrollWidth > caixa.clientWidth + 1);
      });
    }
    /** O percentual dentro de um segmento da faixa só aparece quando cabe;
        os quatro fatos vão a duas colunas quando o cartão é estreito. */
    function medirFaixa() {
      raiz.querySelectorAll('.orc-faixa-seg').forEach(function (seg) {
        const rot = seg.querySelector('.orc-faixa-rot');
        if (rot) rot.hidden = seg.clientWidth < 40;
      });
      const fatosEl = raiz.querySelector('.orc-fatos');
      if (fatosEl) fatosEl.classList.toggle('orc-fatos-2', fatosEl.clientWidth > 0 && fatosEl.clientWidth < 520);
    }

    // Um só ouvinte: abrir e fechar (temas, Comitê Gestor, instituições) e o PPG.
    raiz.addEventListener('click', function (ev) {
      const alvoPpg = ev.target.closest ? ev.target.closest('.orc-ppg-btn[data-ppg]') : null;
      if (alvoPpg && raiz.contains(alvoPpg)) {
        const p = ppgs[Number(alvoPpg.getAttribute('data-ppg'))];
        if (p && typeof api.abrirPopupPpg === 'function') api.abrirPopupPpg(r, p, alvoPpg);
        return;
      }
      const b = ev.target.closest ? ev.target.closest('button[aria-expanded][aria-controls]') : null;
      if (!b || !raiz.contains(b)) return;
      const alvo = document.getElementById(b.getAttribute('aria-controls'));
      const aberto = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
      if (alvo) alvo.hidden = aberto;
      medirRolagem();
    });
    raiz.querySelectorAll('details').forEach(function (d) { d.addEventListener('toggle', medirRolagem); });

    // O gráfico na largura real da caixa, e de novo quando ela muda; a legenda
    // em HTML só quando o gráfico fica sem os rótulos à direita.
    const caixa = raiz.querySelector('#orc-grafico-caixa');
    const legendaEl = raiz.querySelector('#orc-legenda-grafico');
    let larguraAtual = 0;
    function redesenhar() {
      if (caixa) {
        const w = Math.max(280, Math.floor(caixa.clientWidth || 0)) || 560;
        if (w !== larguraAtual) {
          larguraAtual = w;
          caixa.innerHTML = svgArea(w);
          if (legendaEl) legendaEl.hidden = comRotulosAtual;
        }
      }
      medirFaixa();
      medirRolagem();
    }
    redesenhar();
    let agendado = false;
    function agendar() {
      if (agendado) return;
      agendado = true;
      window.requestAnimationFrame(function () { agendado = false; redesenhar(); });
    }
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(agendar).observe(raiz);
    } else {
      window.addEventListener('resize', agendar);
    }
  };
})();
