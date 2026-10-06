/* ======================================================================
   orcamento-executivo.js: proposta A, "Painel executivo", para a
   apresentacao do orcamento na abertura publica da Rede (05/10/2026).
   So a previa local carrega este arquivo; entra por ?orcamento=executivo.

   O desenho, de cima para baixo:
     1. um numero-heroi (o total da Rede e o periodo), quatro fatos ao
        lado e uma leitura em texto;
     2. a faixa de composicao por rubrica (segmentos proporcionais, com
        valor e porcentagem em texto logo abaixo);
     3. tres graficos lado a lado: o anel temas x Comite Gestor, as
        colunas empilhadas por exercicio e as barras ranqueadas por tema;
     4. o Comite Gestor em seis cartoes por instituicao, com a tabela por
        exercicio sob demanda;
     5. cada tema num bloco expansivel com os PPGs por instituicao; o
        nome do PPG e um botao que abre a caixa do orcamento dele.

   Tudo em HTML, CSS e SVG inline, sem biblioteca. As cores de dados vem
   da API (COR_RUBRICA, SERIE_COR e r.ies[].cor); o resto e token de tema.
   A funcao e chamada uma vez por abertura.js (montarPropostaOrcamento)
   com r = publico/resumo, A = window.CGT_ABERTURA_API e raiz = o
   <div id="orcamento-proposta"> ja no DOM.
   ====================================================================== */
(function () {
  'use strict';

  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  const NOME_RUBRICA = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  /** Nos cartoes estreitos do Comite Gestor cabe so' a palavra-chave. */
  const CURTO_RUBRICA = {
    missoes_trabalho: 'Missões',
    acoes_institucionais: 'Ações',
    manutencao_projetos: 'Manutenção',
    bolsas: 'Bolsas',
  };
  const NOME_PAPEL = { coordenadora: 'Coordenadora', associada: 'Associada' };

  /* ---------- utilitarios locais ---------- */

  /** "43,4%": a parte sobre o todo, com uma casa. */
  function pctTxt(parte, todo) {
    const t = Number(todo) || 0;
    const p = t ? (Number(parte) || 0) / t * 100 : 0;
    return p.toFixed(1).replace('.', ',') + '%';
  }

  /** "16,6 mi": valor em milhoes para rotulos curtos de eixo e de topo. */
  function mi(v, minCasas, maxCasas) {
    const n = (Number(v) || 0) / 1e6;
    return n.toLocaleString('pt-BR', { minimumFractionDigits: minCasas, maximumFractionDigits: maxCasas }) + ' mi';
  }

  /** Luminancia relativa (sRGB) de uma cor hex; decide a tinta do texto sobre ela. */
  function luminancia(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return 0;
    const c = [0, 2, 4].map(function (i) {
      const v = parseInt(m[1].substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function tinta(hex) {
    // Branco so' quando contrasta 4,5:1 com o fundo; senao, quase-preto.
    return (1.05 / (luminancia(hex) + 0.05)) >= 4.5 ? '#ffffff' : '#1a1a1a';
  }

  /** Teto e passo "redondos" para um eixo: de 3 a 5 marcas. */
  function escala(max) {
    const m = Math.max(Number(max) || 0, 1);
    const base = Math.pow(10, Math.floor(Math.log10(m)));
    const candidatos = [1, 2, 2.5, 5, 10, 20, 25, 50].map(function (k) { return k * base / 10; });
    for (let i = 0; i < candidatos.length; i++) {
      const passo = candidatos[i];
      if (Math.ceil(m / passo) <= 5) return { topo: Math.ceil(m / passo) * passo, passo: passo };
    }
    return { topo: m, passo: m / 4 };
  }

  /** Um arco SVG de a0 a a1 (radianos, zero no topo, sentido horario). */
  function arco(cx, cy, r, a0, a1) {
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const grande = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + grande + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  }

  /** "2026 a 2029" ou "2027": o intervalo dos anos em que uma serie tem valor. */
  function intervalo(anos, valores) {
    const com = anos.filter(function (_, i) { return (Number(valores[i]) || 0) > 0; });
    if (!com.length) return '';
    return com.length === 1 ? String(com[0]) : com[0] + ' a ' + com[com.length - 1];
  }

  /** "a, b e c" */
  function listar(itens) {
    return itens.join(', ').replace(/, ([^,]*)$/, ' e $1');
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.executivo = function (r, A, raiz) {
    const esc = A.esc, num = A.num, fmtMoeda = A.fmtMoeda, fmtCompacto = A.fmtCompacto, plural = A.plural;
    const COR = A.COR_RUBRICA || {};
    const SERIE = A.SERIE_COR || ['#2E7D32', '#5DCAA5', '#EF9F27', '#85B7EB'];
    raiz.classList.add('orc-executivo');

    /* ================= modelo ================= */

    const anos = (r.anos || []).map(num);
    const nAnos = anos.length;
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    const totalTemas = num(resumo.total_temas);
    const comite = r.comite || {};
    const totalCG = num(comite.total);
    const ppgs = r.ppgs || [];
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const iesDe = {};
    ies.forEach(function (i) { iesDe[i.sigla] = i; });
    const corIes = function (s) { return (iesDe[s] && iesDe[s].cor) || '#999999'; };
    const insts = comite.instituicoes || [];
    const grupos = (r.analises && r.analises.bolsas && r.analises.bolsas.grupos) || [];

    // As rubricas da Rede, da maior para a menor: e' a ordem de tudo
    // (faixa, pilhas, legendas), fixa em todos os graficos.
    const rubricas = (resumo.rubricas || []).map(function (x) { return { chave: x.rubrica, total: num(x.total) }; })
      .filter(function (x) { return x.chave; })
      .sort(function (a, b) { return b.total - a.total; });
    const ORDEM = rubricas.map(function (x) { return x.chave; });
    const nomeDe = function (k) { return NOME_RUBRICA[k] || k; };
    const corDe = function (k) { return COR[k] || '#999999'; };

    // Por exercicio: cada rubrica somada nos temas e no Comite Gestor.
    const porAno = {};
    ORDEM.forEach(function (k) { porAno[k] = anos.map(function () { return 0; }); });
    function somar(lista) {
      (lista || []).forEach(function (l) {
        if (!l || l.rubrica === 'Total' || !porAno[l.rubrica]) return;
        (l.valores || []).forEach(function (v, i) { if (i < nAnos) porAno[l.rubrica][i] += num(v); });
      });
    }
    temas.forEach(function (t) { somar(t.rubricas); });
    insts.forEach(function (i) { somar(i.rubricas); });
    const totalAno = anos.map(function (_, i) { return ORDEM.reduce(function (s, k) { return s + porAno[k][i]; }, 0); });
    const temasAno = anos.map(function (_, i) {
      return temas.reduce(function (s, t) { const l = A.linhaRubrica(t.rubricas, 'Total'); return s + num(l && l.valores && l.valores[i]); }, 0);
    });

    // Os temas, com cor de serie, total, PPGs e o grupo de bolsas deles.
    const modTemas = temas.map(function (t, idx) {
      const tot = A.linhaRubrica(t.rubricas, 'Total');
      const lista = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const numero = t.numero != null ? num(t.numero) : idx + 1;
      const siglas = [];
      lista.forEach(function (p) { if (siglas.indexOf(p.ies) < 0) siglas.push(p.ies); });
      return {
        t: t,
        numero: numero,
        cor: SERIE[(numero - 1) % SERIE.length] || '#999999',
        total: tot ? num(tot.total) : 0,
        valores: anos.map(function (_, i) { return num(tot && tot.valores && tot.valores[i]); }),
        rubricas: ORDEM.map(function (k) { const l = A.linhaRubrica(t.rubricas, k); return l ? { chave: k, total: num(l.total) } : null; }).filter(Boolean),
        ppgs: lista,
        nIes: (Array.isArray(t.ies_participantes) && t.ies_participantes.length) ? t.ies_participantes.length : siglas.length,
        bolsas: grupos.find(function (g) { return g.chave === 'tema-' + numero; }) || null,
      };
    });
    const maxTema = Math.max.apply(null, [1].concat(modTemas.map(function (m) { return m.total; })));

    // O Comite Gestor por instituicao, da maior para a menor.
    const modCG = insts.map(function (inst) {
      const t = A.linhaRubrica(inst.rubricas, 'Total');
      const i = iesDe[inst.ies] || {};
      return {
        sigla: inst.ies,
        papel: inst.papel || i.papel || '',
        cor: corIes(inst.ies),
        ordem: num(i.ordem) || 99,
        total: t ? num(t.total) : 0,
        valoresAno: anos.map(function (_, k) { return num(t && t.valores && t.valores[k]); }),
        rubricas: ORDEM.map(function (k) {
          const l = A.linhaRubrica(inst.rubricas, k);
          return l ? { chave: k, total: num(l.total), valores: anos.map(function (_, j) { return num(l.valores && l.valores[j]); }) } : null;
        }).filter(Boolean),
      };
    }).sort(function (x, y) { return (y.total - x.total) || (x.ordem - y.ordem); });
    const maxCG = Math.max.apply(null, [1].concat(modCG.map(function (d) { return d.total; })));
    const chavesCG = ORDEM.filter(function (k) { return modCG.some(function (d) { return d.rubricas.some(function (x) { return x.chave === k; }); }); });
    const cgRubrica = {};
    chavesCG.forEach(function (k) {
      cgRubrica[k] = { total: 0, valores: anos.map(function () { return 0; }), quem: [] };
      modCG.forEach(function (d) {
        const x = d.rubricas.find(function (y) { return y.chave === k; });
        if (!x || !x.total) return;
        cgRubrica[k].total += x.total;
        cgRubrica[k].quem.push(d.sigla);
        x.valores.forEach(function (v, i) { cgRubrica[k].valores[i] += v; });
      });
    });

    // Fatos do cabecalho.
    const ufs = [];
    ies.forEach(function (i) { if (i.uf && ufs.indexOf(i.uf) < 0) ufs.push(i.uf); });
    const bolsasRede = grupos.find(function (g) { return g.chave === 'rede'; }) || null;
    const exterior = bolsasRede ? (bolsasRede.destinos || []).find(function (d) { return d.chave === 'exterior'; }) : null;

    /* ================= pecas ================= */

    function sw(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function legenda(chaves, nomes) {
      return '<ul class="orc-legenda" aria-label="Legenda das rubricas">'
        + chaves.map(function (k) { return '<li>' + sw(corDe(k)) + esc((nomes || NOME_RUBRICA)[k] || k) + '</li>'; }).join('')
        + '</ul>';
    }
    function badge(m) {
      return '<span class="orc-tema-badge" style="background:' + esc(m.cor) + ';color:' + tinta(m.cor) + '">T' + esc(m.numero) + '</span>';
    }
    const CHEV = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
      + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
    function botaoAlterna(idAlvo, abre, fecha) {
      return '<button type="button" class="orc-botao" aria-expanded="false" aria-controls="' + esc(idAlvo) + '">'
        + '<span class="orc-botao-abre">' + esc(abre) + '</span><span class="orc-botao-fecha">' + esc(fecha) + '</span>' + CHEV + '</button>';
    }
    /** Uma tabela: cab[0] e' o rotulo da coluna das linhas. */
    function tabela(id, legendaTxt, cab, linhas) {
      return '<div id="' + esc(id) + '" class="orc-rolagem" hidden><table class="orc-tabela"><caption class="orc-sr">' + esc(legendaTxt) + '</caption>'
        + '<thead><tr>' + cab.map(function (c, i) { return '<th scope="col"' + (i === 0 ? ' class="orc-td-rot"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
        + linhas.map(function (l) {
          return '<tr' + (l.total ? ' class="orc-tr-total"' : '') + '><th scope="row" class="orc-td-rot">' + esc(l.rotulo) + '</th>'
            + l.celulas.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
        }).join('')
        + '</tbody></table></div>';
    }

    /* ---------- 1. heroi ---------- */

    const periodo = nAnos ? (nAnos === 1 ? String(anos[0]) : anos[0] + ' a ' + anos[nAnos - 1]) : '';
    const mHero = /^(R\$)\s(.+?)\s(mi|mil)$/.exec(fmtCompacto(total));
    const heroiNum = mHero
      ? '<span class="orc-heroi-moeda">' + esc(mHero[1]) + '</span>' + esc(mHero[2]) + '<span class="orc-heroi-unid">' + esc(mHero[3]) + '</span>'
      : esc(fmtCompacto(total));

    const frases = [];
    if (ORDEM.length && total) {
      frases.push('A maior rubrica é ' + nomeDe(ORDEM[0]) + ', com ' + pctTxt(rubricas[0].total, total) + ' do total.');
    }
    const anosTemas = intervalo(anos, temasAno);
    if (temas.length && totalTemas && anosTemas) {
      frases.push('Os ' + plural(temas.length, 'tema concentra', 'temas concentram') + ' ' + pctTxt(totalTemas, total)
        + ' e ' + (temas.length === 1 ? 'tem' : 'têm') + ' valor de ' + anosTemas + '.');
    }
    const soComite = anos.filter(function (_, i) { return temasAno[i] <= 0 && totalAno[i] > 0; });
    if (soComite.length) {
      const soma = soComite.reduce(function (s, a) { return s + totalAno[anos.indexOf(a)]; }, 0);
      frases.push('Em ' + listar(soComite.map(String)) + ' só o Comitê Gestor tem orçamento: ' + fmtCompacto(soma) + '.');
    }

    const fatos = [
      { rot: 'Temas', val: String(temas.length), sub: '' },
      { rot: 'Programas de pós-graduação', val: String(ppgs.length), sub: '' },
      { rot: 'Instituições', val: String(ies.length), sub: ufs.length ? 'em ' + plural(ufs.length, 'estado', 'estados') : '' },
    ];
    if (bolsasRede) {
      fatos.push({ rot: 'Cotas de bolsa', val: A.fmtInt(bolsasRede.cotas), sub: exterior ? A.fmtInt(exterior.cotas) + ' no exterior' : '' });
    }

    const heroi = '<header class="orc-heroi">'
      + '<div class="orc-heroi-esq">'
      + '<h2 class="orc-rotulo">Orçamento aprovado da Rede' + (periodo ? ' · ' + esc(periodo) : '') + '</h2>'
      + '<p class="orc-heroi-num">' + heroiNum + '</p>'
      + '<p class="orc-heroi-exato">' + esc(fmtMoeda(total)) + (nAnos ? ' em ' + esc(plural(nAnos, 'exercício', 'exercícios')) : '') + '</p>'
      + (frases.length ? '<p class="orc-leitura">' + esc(frases.join(' ')) + '</p>' : '')
      + '</div>'
      + '<dl class="orc-fatos">' + fatos.map(function (f) {
        return '<div><dt>' + esc(f.rot) + '</dt><dd>' + esc(f.val) + (f.sub ? '<small>' + esc(f.sub) + '</small>' : '') + '</dd></div>';
      }).join('') + '</dl>'
      + '</header>';

    /* ---------- 2. faixa de composicao por rubrica ---------- */

    const faixa = '<section class="orc-faixa" aria-labelledby="orc-faixa-tit">'
      + '<h3 id="orc-faixa-tit" class="orc-rotulo">Composição por rubrica</h3>'
      + '<div class="orc-faixa-barra" role="img" aria-label="' + esc(rubricas.map(function (x) { return nomeDe(x.chave) + ' ' + pctTxt(x.total, total); }).join(', ')) + '">'
      + rubricas.map(function (x) {
        const cor = corDe(x.chave), p = pctTxt(x.total, total);
        return '<div class="orc-seg" style="flex-grow:' + (total ? (x.total / total * 1000).toFixed(2) : 1) + ';background:' + esc(cor) + ';color:' + tinta(cor) + '"'
          + ' data-dica="' + esc(nomeDe(x.chave) + ': ' + fmtMoeda(x.total) + ' (' + p + ')') + '">'
          + '<span class="orc-seg-rot"><span class="orc-seg-nome">' + esc(nomeDe(x.chave)) + ' </span>' + p + '</span></div>';
      }).join('')
      + '</div>'
      + '<ul class="orc-faixa-legenda">' + rubricas.map(function (x) {
        return '<li><span class="orc-leg-nome">' + sw(corDe(x.chave)) + esc(nomeDe(x.chave)) + '</span>'
          + '<strong class="orc-leg-val">' + esc(fmtMoeda(x.total)) + '</strong>'
          + '<span class="orc-leg-pct">' + pctTxt(x.total, total) + ' do total</span></li>';
      }).join('') + '</ul>'
      + '</section>';

    /* ---------- 3a. anel temas x Comite Gestor ---------- */

    const R0 = 46, LARG = 15, GAP = 2.5 / R0;
    const partes = [
      { frac: total ? totalTemas / total : 0, classe: 'orc-arco-temas', dica: plural(temas.length, 'tema', 'temas') + ': ' + fmtMoeda(totalTemas) + ' (' + pctTxt(totalTemas, total) + ')' },
      { frac: total ? totalCG / total : 0, classe: 'orc-arco-cg', dica: 'Comitê Gestor: ' + fmtMoeda(totalCG) + ' (' + pctTxt(totalCG, total) + ')' },
    ];
    let a = -Math.PI / 2, arcos = '';
    partes.forEach(function (s) {
      const ang = s.frac * Math.PI * 2;
      if (ang > GAP * 1.5) {
        arcos += '<path class="' + s.classe + '" d="' + arco(60, 60, R0, a + GAP / 2, a + ang - GAP / 2) + '" fill="none" stroke-width="' + LARG + '"><title>' + esc(s.dica) + '</title></path>';
      }
      a += ang;
    });
    const anel = '<figure class="orc-painel orc-anel-painel">'
      + '<figcaption><h3 class="orc-rotulo">Temas e Comitê Gestor</h3><p class="orc-sub">Quanto vai aos temas e quanto fica na gestão da Rede.</p></figcaption>'
      + '<div class="orc-anel-corpo">'
      + '<div class="orc-anel-wrap">'
      + '<svg class="orc-anel" viewBox="0 0 120 120" role="img" aria-labelledby="orc-anel-tit"><title id="orc-anel-tit">' + esc(partes.map(function (p) { return p.dica; }).join('; ')) + '</title>'
      + '<circle class="orc-anel-trilho" cx="60" cy="60" r="' + R0 + '" fill="none" stroke-width="' + LARG + '"></circle>' + arcos + '</svg>'
      + '<div class="orc-anel-centro" aria-hidden="true"><strong>' + pctTxt(totalTemas, total) + '</strong><span>nos temas</span></div>'
      + '</div>'
      + '<ul class="orc-anel-legenda">'
      + '<li><span class="orc-sw orc-sw-acento" aria-hidden="true"></span><span>' + esc(plural(temas.length, 'tema', 'temas')) + '</span><strong>' + esc(fmtMoeda(totalTemas)) + '</strong><span class="orc-pct">' + pctTxt(totalTemas, total) + ' do total' + (anosTemas ? ' · ' + esc(anosTemas) : '') + '</span></li>'
      + '<li><span class="orc-sw orc-sw-neutro" aria-hidden="true"></span><span>Comitê Gestor</span><strong>' + esc(fmtMoeda(totalCG)) + '</strong><span class="orc-pct">' + pctTxt(totalCG, total) + ' do total · ' + esc(intervalo(anos, modCG.length ? anos.map(function (_, i) { return modCG.reduce(function (s, d) { return s + d.valoresAno[i]; }, 0); }) : [])) + '</span></li>'
      + '</ul>'
      + '</div></figure>';

    /* ---------- 3b. colunas empilhadas por exercicio ---------- */

    const sc = escala(Math.max.apply(null, [1].concat(totalAno)));
    const nMarcas = Math.round(sc.topo / sc.passo);
    let grade = '';
    for (let k = 0; k <= nMarcas; k++) {
      const v = k * sc.passo;
      grade += '<div class="orc-col-grade" style="bottom:' + (v / sc.topo * 100).toFixed(2) + '%"><span>' + (k === 0 ? '0' : esc(mi(v, 0, 1))) + '</span></div>';
    }
    const celulas = anos.map(function (ano, i) {
      const tot = totalAno[i];
      const h = (tot / sc.topo * 100).toFixed(2);
      const segs = ORDEM.map(function (k) { return { k: k, v: porAno[k][i] }; }).filter(function (s) { return s.v > 0; });
      return '<div class="orc-col-cel">'
        + '<div class="orc-col-pilha" style="height:' + h + '%">'
        + segs.map(function (s) {
          return '<span class="orc-col-seg" style="flex-grow:' + (s.v / 1e4).toFixed(3) + ';background:' + esc(corDe(s.k)) + '"'
            + ' data-dica="' + esc(ano + ' · ' + nomeDe(s.k) + ': ' + fmtMoeda(s.v)) + '"></span>';
        }).join('')
        + '</div>'
        + '<span class="orc-col-total" style="bottom:calc(' + h + '% + 6px)">' + esc(mi(tot, 1, 1)) + '</span>'
        + '</div>';
    }).join('');
    const colunas = '<figure class="orc-painel orc-colunas-painel">'
      + '<figcaption><h3 class="orc-rotulo">Por exercício</h3><p class="orc-sub">O total de cada ano, empilhado por rubrica, em milhões de reais.</p></figcaption>'
      + legenda(ORDEM)
      + '<div class="orc-colunas" style="--n:' + nAnos + '" role="img" aria-label="' + esc('Orçamento por exercício: ' + anos.map(function (ano, i) { return ano + ' ' + fmtMoeda(totalAno[i]); }).join('; ')) + '">'
      + '<div class="orc-col-plot">' + grade + '<div class="orc-col-cels">' + celulas + '</div></div>'
      + '<div class="orc-col-eixo">' + anos.map(function (ano) { return '<span>' + esc(ano) + '</span>'; }).join('') + '</div>'
      + '</div>'
      + botaoAlterna('orc-tab-anos', 'Ver a tabela', 'Ocultar a tabela')
      + '</figure>';
    // A tabela fica fora do painel estreito: aberta, ocupa a linha inteira
    // abaixo dos tres graficos (CSS: .orc-graficos > .orc-rolagem).
    const tabelaAnos = tabela('orc-tab-anos', 'Orçamento por exercício e rubrica, em reais',
      ['Rubrica'].concat(anos.map(String), ['Total']),
      ORDEM.map(function (k) {
        const linha = porAno[k];
        return { rotulo: nomeDe(k), celulas: linha.map(fmtMoeda).concat([fmtMoeda(linha.reduce(function (s, v) { return s + v; }, 0))]) };
      }).concat([{ rotulo: 'Total', total: true, celulas: totalAno.map(fmtMoeda).concat([fmtMoeda(total)]) }]));

    /* ---------- 3c. barras ranqueadas por tema ---------- */

    const ranque = modTemas.slice().sort(function (x, y) { return y.total - x.total; });
    const barras = '<figure class="orc-painel orc-barras-painel">'
      + '<figcaption><h3 class="orc-rotulo">Por tema</h3><p class="orc-sub">Os temas do maior para o menor orçamento, com programas e instituições de cada um.</p></figcaption>'
      + '<ol class="orc-barras">' + ranque.map(function (m) {
        return '<li class="orc-barra">'
          + '<div class="orc-barra-topo">' + badge(m) + '<span class="orc-barra-nome">' + esc(m.t.tema) + '</span><strong class="orc-barra-val">' + esc(fmtMoeda(m.total)) + '</strong></div>'
          + '<div class="orc-trilho" aria-hidden="true"><span class="orc-fill" style="width:' + (m.total / maxTema * 100).toFixed(1) + '%;background:' + esc(m.cor) + '"'
          + ' data-dica="' + esc(m.t.tema + ': ' + fmtMoeda(m.total)) + '"></span></div>'
          + '<span class="orc-barra-sub">' + esc(plural(m.ppgs.length, 'programa', 'programas')) + ' em ' + esc(plural(m.nIes, 'instituição', 'instituições')) + ' · ' + pctTxt(m.total, totalTemas) + ' dos temas</span>'
          + '</li>';
      }).join('') + '</ol>'
      + '</figure>';

    /* ---------- 4. Comite Gestor ---------- */

    // "Missões de trabalho e Ações institucionais: 2026 a 2029 · Bolsas: 2027 a 2030, só da UFG"
    const faixasCG = [];
    chavesCG.forEach(function (k) {
      const info = cgRubrica[k];
      const per = intervalo(anos, info.valores);
      const quem = info.quem.length && info.quem.length < modCG.length ? ', só ' + (info.quem.length === 1 ? 'da ' : 'de ') + listar(info.quem) : '';
      const igual = faixasCG.find(function (f) { return f.per === per && f.quem === quem; });
      if (igual) igual.nomes.push(nomeDe(k)); else faixasCG.push({ per: per, quem: quem, nomes: [nomeDe(k)] });
    });
    const subCG = fmtMoeda(totalCG) + ', ' + pctTxt(totalCG, total) + ' da Rede: '
      + chavesCG.map(function (k) { return nomeDe(k).toLowerCase() + ' ' + fmtMoeda(cgRubrica[k].total); }).join(', ') + '. '
      + faixasCG.map(function (f) { return listar(f.nomes) + ': ' + f.per + f.quem; }).join(' · ') + '.';

    const cartoes = modCG.map(function (d) {
      const comValor = d.rubricas.filter(function (x) { return x.total > 0; });
      return '<li class="orc-cartao" style="--ies:' + esc(d.cor) + '">'
        + '<div class="orc-cartao-cab"><span class="orc-cartao-sigla">' + esc(d.sigla) + '</span><span class="orc-cartao-papel">' + esc(NOME_PAPEL[d.papel] || d.papel) + '</span></div>'
        + '<strong class="orc-cartao-total">' + esc(fmtMoeda(d.total)) + '</strong>'
        + '<span class="orc-cartao-pct">' + pctTxt(d.total, totalCG) + ' do Comitê</span>'
        + '<div class="orc-mini" style="width:' + (d.total / maxCG * 100).toFixed(1) + '%" aria-hidden="true">'
        + comValor.map(function (x) {
          return '<span style="flex-grow:' + (x.total / 1e3).toFixed(2) + ';background:' + esc(corDe(x.chave)) + '" data-dica="' + esc(d.sigla + ' · ' + nomeDe(x.chave) + ': ' + fmtMoeda(x.total)) + '"></span>';
        }).join('')
        + '</div>'
        + '<ul class="orc-cartao-rubricas">' + chavesCG.map(function (k) {
          const x = d.rubricas.find(function (y) { return y.chave === k; });
          const v = x ? x.total : 0;
          return '<li>' + sw(corDe(k)) + '<span>' + esc(CURTO_RUBRICA[k] || nomeDe(k)) + '</span><strong' + (v ? '' : ' class="orc-zero"') + '>' + esc(fmtMoeda(v)) + '</strong></li>';
        }).join('') + '</ul>'
        + '</li>';
    }).join('');

    const linhasCG = modCG.map(function (d) {
      return { rotulo: d.sigla, celulas: d.valoresAno.map(fmtMoeda).concat([fmtMoeda(d.total)]) };
    });
    chavesCG.forEach(function (k) {
      linhasCG.push({ rotulo: nomeDe(k), celulas: cgRubrica[k].valores.map(fmtMoeda).concat([fmtMoeda(cgRubrica[k].total)]) });
    });
    linhasCG.push({ rotulo: 'Comitê Gestor', total: true, celulas: anos.map(function (_, i) { return fmtMoeda(modCG.reduce(function (s, d) { return s + d.valoresAno[i]; }, 0)); }).concat([fmtMoeda(totalCG)]) });

    const comiteHtml = '<section class="orc-bloco orc-comite" aria-labelledby="orc-comite-tit">'
      + '<div class="orc-bloco-cab"><div>'
      + '<p class="orc-rotulo">Gestão da Rede</p>'
      + '<h2 id="orc-comite-tit" class="orc-bloco-titulo">Comitê Gestor por instituição</h2>'
      + '<p class="orc-sub">' + esc(subCG) + '</p>'
      + '</div>' + botaoAlterna('orc-tab-comite', 'Ver por exercício', 'Ocultar a tabela') + '</div>'
      + legenda(chavesCG)
      + '<ul class="orc-cartoes">' + cartoes + '</ul>'
      + tabela('orc-tab-comite', 'Comitê Gestor por instituição e exercício, em reais',
        ['Instituição'].concat(anos.map(String), ['Total']), linhasCG)
      + '</section>';

    /* ---------- 5. temas, com os PPGs por instituicao ---------- */

    function grupoIes(i, lista) {
      return '<div class="orc-ies-grupo">'
        + '<h4 class="orc-ies-cab"><span class="orc-dot" style="background:' + esc(i.cor) + '" aria-hidden="true"></span>' + esc(i.sigla)
        + '<span class="orc-ies-n">' + esc(plural(lista.length, 'PPG', 'PPGs')) + '</span></h4>'
        + '<ul class="orc-ppgs">' + lista.map(function (p) {
          const idx = ppgs.indexOf(p);
          const nc = A.corNota(p.nota);
          const nome = (p.orcamento && idx >= 0)
            ? '<button type="button" class="orc-ppg" data-ppg="' + idx + '" aria-haspopup="dialog">' + esc(p.ppg) + '</button>'
            : '<span class="orc-ppg-txt">' + esc(p.ppg) + '</span>';
          return '<li><span class="orc-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" title="Nota CAPES ' + esc(p.nota || 'não informada') + '">' + esc(p.nota || '-') + '</span>' + nome + '</li>';
        }).join('') + '</ul>'
        + '</div>';
    }

    const temasHtml = modTemas.map(function (m) {
      const id = 'orc-tema-' + m.numero;
      const t = m.t;
      const chips = anos.map(function (ano, i) {
        return m.valores[i] > 0 ? '<span class="orc-chip"><span class="orc-chip-ano">' + esc(ano) + '</span>' + esc(fmtMoeda(m.valores[i])) + '</span>' : '';
      }).join('');
      const comp = m.rubricas.filter(function (x) { return x.total > 0; });
      // Os grupos por instituicao, na ordem das IES (a coordenadora primeiro);
      // PPG de sigla desconhecida ganha um grupo proprio no fim.
      const presentes = ies.filter(function (i) { return m.ppgs.some(function (p) { return p.ies === i.sigla; }); });
      const soltas = [];
      m.ppgs.forEach(function (p) { if (!iesDe[p.ies] && soltas.indexOf(p.ies) < 0) soltas.push(p.ies); });
      const gruposHtml = presentes.map(function (i) { return grupoIes(i, m.ppgs.filter(function (p) { return p.ies === i.sigla; })); })
        .concat(soltas.map(function (s) { return grupoIes({ sigla: s, cor: '#999999' }, m.ppgs.filter(function (p) { return p.ies === s; })); })).join('');

      const meta = [
        { rot: 'Programas', val: String(m.ppgs.length) },
        { rot: 'Instituições', val: String(m.nIes) },
        { rot: 'ODS', val: String((t.ods || []).length) },
        { rot: 'Políticas públicas', val: String((t.politicas || []).length) },
        { rot: 'Ações', val: String(num(t.acoes)) },
        { rot: 'Indicadores', val: String(num(t.indicadores)) },
      ];
      let bolsasHtml = '';
      if (m.bolsas) {
        const b = m.bolsas;
        // "80 doutorado sanduíche", "85 no exterior": so' a inicial cai,
        // para "no Brasil" seguir maiusculo.
        const minuscula = function (s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); };
        const mods = (b.modalidades || []).map(function (x) { return A.fmtInt(x.cotas) + ' ' + minuscula(x.nome || x.chave); });
        const dest = (b.destinos || []).map(function (x) { return A.fmtInt(x.cotas) + ' ' + minuscula(x.nome || x.chave); });
        bolsasHtml = '<div class="orc-meta-largo"><dt>Cotas de bolsa</dt><dd>' + esc(A.fmtInt(b.cotas)) + '<small>' + esc(fmtMoeda(b.valor)) + (mods.length ? ' · ' + esc(mods.join(', ')) : '') + (dest.length ? ' · ' + esc(dest.join(' e ')) : '') + '</small></dd></div>';
      }

      return '<article class="orc-tema" style="--tema:' + esc(m.cor) + '">'
        + '<h3 class="orc-tema-h"><button type="button" class="orc-tema-btn" aria-expanded="false" aria-controls="' + id + '">'
        + badge(m)
        + '<span class="orc-tema-nome">' + esc(t.tema) + '<small>' + (t.coordenador ? 'Coordenação: ' + esc(t.coordenador) + ' · ' : '') + esc(plural(m.ppgs.length, 'programa', 'programas')) + ' em ' + esc(plural(m.nIes, 'instituição', 'instituições')) + '</small></span>'
        + '<span class="orc-tema-anos">' + chips + '</span>'
        + '<strong class="orc-tema-total">' + esc(fmtMoeda(m.total)) + '</strong>'
        + CHEV
        + '</button></h3>'
        + '<div class="orc-tema-comp">'
        + '<div class="orc-stack" aria-hidden="true">' + comp.map(function (x) {
          return '<span style="flex-grow:' + (x.total / 1e3).toFixed(2) + ';background:' + esc(corDe(x.chave)) + '" data-dica="' + esc(nomeDe(x.chave) + ': ' + fmtMoeda(x.total) + ' (' + pctTxt(x.total, m.total) + ')') + '"></span>';
        }).join('') + '</div>'
        + '<ul class="orc-tema-comp-vals">' + comp.map(function (x) {
          return '<li>' + sw(corDe(x.chave)) + esc(nomeDe(x.chave)) + ' <strong>' + esc(fmtMoeda(x.total)) + '</strong> <span>' + pctTxt(x.total, m.total) + '</span></li>';
        }).join('') + '</ul>'
        + '</div>'
        + '<div id="' + id + '" class="orc-tema-corpo" hidden>'
        + '<dl class="orc-tema-meta">' + meta.map(function (f) { return '<div><dt>' + esc(f.rot) + '</dt><dd>' + esc(f.val) + '</dd></div>'; }).join('') + bolsasHtml + '</dl>'
        + '<div class="orc-tema-ies">' + gruposHtml + '</div>'
        + '</div>'
        + '</article>';
    }).join('');

    const temasSecao = '<section class="orc-bloco orc-temas" aria-labelledby="orc-temas-tit">'
      + '<div class="orc-bloco-cab"><div>'
      + '<p class="orc-rotulo">Os temas</p>'
      + '<h2 id="orc-temas-tit" class="orc-bloco-titulo">Valores por tema e os programas de cada um</h2>'
      + '<p class="orc-sub">' + esc(plural(temas.length, 'tema soma', 'temas somam') + ' ' + fmtMoeda(totalTemas) + ', ' + pctTxt(totalTemas, total) + ' da Rede' + (anosTemas ? ', de ' + anosTemas : '') + '. Abra um tema para ver os programas por instituição; o nome do programa abre o orçamento dele.') + '</p>'
      + '</div></div>'
      + legenda(ORDEM.filter(function (k) { return modTemas.some(function (m) { return m.rubricas.some(function (x) { return x.chave === k && x.total > 0; }); }); }))
      + '<div class="orc-temas-lista">' + temasHtml + '</div>'
      + '</section>';

    /* ---------- rodape ---------- */

    const notaPpg = (r.ppgs_orcamento && r.ppgs_orcamento.nota) || '';
    const rodape = '<p class="orc-fonte">' + (r.fonte ? '<strong>Fonte:</strong> ' + esc(r.fonte) + '. ' : '') + esc(notaPpg) + '</p>';

    raiz.innerHTML = heroi + faixa + '<div class="orc-graficos">' + anel + colunas + barras + tabelaAnos + '</div>' + comiteHtml + temasSecao + rodape;

    /* ================= comportamento ================= */

    // Blocos e tabelas sob demanda: todo botao com aria-controls alterna o alvo.
    raiz.querySelectorAll('button[aria-controls]').forEach(function (b) {
      b.addEventListener('click', function () {
        const alvo = document.getElementById(b.getAttribute('aria-controls'));
        if (!alvo) return;
        const aberto = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        alvo.hidden = aberto;
        const tema = b.closest('.orc-tema');
        if (tema) tema.classList.toggle('orc-aberto', !aberto);
      });
    });

    // O nome do PPG abre a caixa do orcamento dele; o foco volta ao botao.
    raiz.querySelectorAll('.orc-ppg[data-ppg]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = ppgs[Number(b.getAttribute('data-ppg'))];
        if (p) A.abrirPopupPpg(r, p, b);
      });
    });

    // Dica ao passar o ponteiro sobre um segmento (so' reforco: todo valor
    // tambem esta' em texto ou na tabela).
    const dica = document.createElement('div');
    dica.className = 'orc-dica';
    dica.setAttribute('aria-hidden', 'true');
    dica.hidden = true;
    raiz.appendChild(dica);
    function mostrarDica(alvo) {
      dica.textContent = alvo.getAttribute('data-dica');
      dica.hidden = false;
      const rr = raiz.getBoundingClientRect();
      const tr = alvo.getBoundingClientRect();
      const w = dica.offsetWidth;
      let x = tr.left - rr.left + tr.width / 2 - w / 2;
      x = Math.max(0, Math.min(x, raiz.clientWidth - w));
      dica.style.left = x + 'px';
      dica.style.top = (tr.top - rr.top - 8) + 'px';
    }
    raiz.addEventListener('pointerover', function (e) {
      const alvo = e.target && e.target.closest ? e.target.closest('[data-dica]') : null;
      if (alvo && raiz.contains(alvo)) mostrarDica(alvo);
    });
    raiz.addEventListener('pointerout', function (e) {
      const alvo = e.target && e.target.closest ? e.target.closest('[data-dica]') : null;
      if (!alvo) return;
      if (e.relatedTarget && alvo.contains(e.relatedTarget)) return;
      dica.hidden = true;
    });
  };
})();
