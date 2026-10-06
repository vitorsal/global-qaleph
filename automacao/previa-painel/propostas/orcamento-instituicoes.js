/* ======================================================================
   orcamento-instituicoes.js: proposta H, "Por instituicao", para a
   apresentacao do orcamento na abertura publica da Rede (05/10/2026).
   So a previa local carrega este arquivo; entra por ?orcamento=instituicoes.

   A pergunta que organiza a tela e a que cada reitoria faz: "o que a minha
   instituicao recebe?". De cima para baixo:
     1. o numero-heroi (o total e o periodo) com uma leitura em texto e, ao
        lado, a composicao por rubrica e a divisao temas x Comite Gestor;
     2. a legenda dos quatro temas, que tambem e filtro (botoes
        aria-pressed): destaca os pontos daquele tema e esmaece os outros;
     3. uma linha por instituicao (a coordenadora primeiro): logo, nome e
        papel; no centro uma faixa de pontos, um ponto por PPG, na cor do
        tema, posicionado pelo orcamento de 2027 a 2030 e empilhado em
        fileiras quando se sobrepoe; cada ponto e um botao que abre a caixa
        do PPG. A direita, a soma dos programas, a parcela do Comite Gestor
        e o total, com uma barra de dois segmentos na mesma escala para as
        seis; "Detalhes" abre o Comite por rubrica e exercicio e a lista
        dos programas;
     4. os cinco exercicios em colunas, com a tabela sob demanda;
     5. os quatro temas em blocos expansiveis com valor, rubricas, bolsas e
        os PPGs por instituicao;
     6. a fonte e a ressalva do rateio.

   Tudo em HTML, CSS e SVG inline, sem biblioteca. As fileiras da faixa sao
   calculadas na largura real (ResizeObserver): a posicao horizontal de
   cada ponto e sempre exata, e o que muda com a largura e so quantas
   fileiras a pilha precisa. Quando varios programas tem o mesmo rateio
   (na UFG, cinco a sete por valor), a pilha cresce alem de tres fileiras
   em vez de esconder um ponto atras do outro.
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
  const NOME_PAPEL = { coordenadora: 'Coordenadora', associada: 'Associada' };
  /** O verde da Rede: no escuro troca pela versao clareada (CSS, --orc-verde). */
  const VERDE_REDE = '#2e7d32';

  /* Geometria da faixa de pontos, em px. */
  const PASSO = 12;        // distancia entre os centros de duas fileiras
  const FOLGA = 12;        // distancia minima entre centros na mesma fileira
  const MARGEM = 8;        // respiro acima e abaixo da pilha
  const MIN_FILEIRAS = 3;  // altura minima: tres fileiras, mesmo sem sobreposicao

  /* ---------- utilitarios locais ---------- */

  /** "43,4%": a parte sobre o todo, com uma casa. */
  function pctTxt(parte, todo) {
    const t = Number(todo) || 0;
    const p = t ? (Number(parte) || 0) / t * 100 : 0;
    return p.toFixed(1).replace('.', ',') + '%';
  }

  /** "1,5 mi": valor em milhoes, para rotulos curtos de eixo. */
  function mi(v, minCasas, maxCasas) {
    const n = (Number(v) || 0) / 1e6;
    return n.toLocaleString('pt-BR', { minimumFractionDigits: minCasas, maximumFractionDigits: maxCasas }) + ' mi';
  }

  /** As marcas "redondas" de um eixo de 0 a max: de 3 a 6 marcas, nunca alem de max. */
  function marcasDe(max) {
    const m = Math.max(Number(max) || 0, 1);
    const base = Math.pow(10, Math.floor(Math.log10(m)));
    const candidatos = [1, 2, 2.5, 5, 10, 20, 25, 50].map(function (k) { return k * base / 10; });
    for (let i = 0; i < candidatos.length; i++) {
      const passo = candidatos[i];
      const n = Math.floor(m / passo);
      if (n <= 5) {
        const lista = [];
        for (let k = 0; k <= n; k++) lista.push(k * passo);
        return lista;
      }
    }
    return [0, m];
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

  /** Uma cor de dado segura nos dois temas: o verde da Rede vira token. */
  function corSegura(hex) {
    const h = String(hex || '').trim().toLowerCase();
    if (!h) return 'var(--orc-neutro)';
    return h === VERDE_REDE ? 'var(--orc-verde)' : h;
  }

  function slug(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.instituicoes = function (r, A, raiz) {
    const esc = A.esc, num = A.num, fmtMoeda = A.fmtMoeda, fmtCompacto = A.fmtCompacto, plural = A.plural, fmtInt = A.fmtInt;
    const COR = A.COR_RUBRICA || {};
    const SERIE = A.SERIE_COR || ['#2E7D32', '#5DCAA5', '#EF9F27', '#85B7EB'];
    raiz.classList.add('orc-instituicoes');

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
    // A coordenadora primeiro; depois a ordem do documento.
    const ies = (r.ies || []).slice().sort(function (a, b) {
      const ca = a.papel === 'coordenadora' ? 0 : 1, cb = b.papel === 'coordenadora' ? 0 : 1;
      return (ca - cb) || (num(a.ordem) - num(b.ordem));
    });
    const iesDe = {};
    ies.forEach(function (i) { iesDe[i.sigla] = i; });
    const insts = comite.instituicoes || [];
    const grupos = (r.analises && r.analises.bolsas && r.analises.bolsas.grupos) || [];
    const ppgsOrc = r.ppgs_orcamento || {};
    const anosPpg = (ppgsOrc.anos || []).map(num);
    const periodoPpg = anosPpg.length ? (anosPpg.length === 1 ? String(anosPpg[0]) : anosPpg[0] + ' a ' + anosPpg[anosPpg.length - 1]) : '';

    // As rubricas da Rede, da maior para a menor: a ordem fixa de todas as pilhas.
    const rubricas = (resumo.rubricas || []).map(function (x) { return { chave: x.rubrica, total: num(x.total) }; })
      .filter(function (x) { return x.chave; })
      .sort(function (a, b) { return b.total - a.total; });
    const ORDEM = rubricas.map(function (x) { return x.chave; });
    const nomeDe = function (k) { return NOME_RUBRICA[k] || k; };
    const corDe = function (k) { return corSegura(COR[k] || '#999999'); };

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
    const cgAno = anos.map(function (_, i) {
      return insts.reduce(function (s, inst) { const l = A.linhaRubrica(inst.rubricas, 'Total'); return s + num(l && l.valores && l.valores[i]); }, 0);
    });
    const anosTemas = intervalo(anos, temasAno);
    const anosCG = intervalo(anos, cgAno);

    // Os temas: cor de serie, total, rubricas, PPGs (preenchidos abaixo) e bolsas.
    const modTemas = temas.map(function (t, idx) {
      const tot = A.linhaRubrica(t.rubricas, 'Total');
      const numero = t.numero != null ? num(t.numero) : idx + 1;
      return {
        t: t,
        numero: numero,
        cor: corSegura(SERIE[(numero - 1) % SERIE.length]),
        total: tot ? num(tot.total) : 0,
        valores: anos.map(function (_, i) { return num(tot && tot.valores && tot.valores[i]); }),
        rubricas: ORDEM.map(function (k) { const l = A.linhaRubrica(t.rubricas, k); return l && num(l.total) > 0 ? { chave: k, total: num(l.total) } : null; }).filter(Boolean),
        ppgs: [],
        bolsas: grupos.find(function (g) { return g.chave === 'tema-' + numero; }) || null,
      };
    });
    const temaDe = {};
    modTemas.forEach(function (m) { temaDe[m.t.tema] = m; });

    // Os PPGs: tema, valor de quatro anos (rateio) e cotas.
    const modPpgs = ppgs.map(function (p, idx) {
      const tema = (Array.isArray(p.temas) && p.temas.length) ? (temaDe[p.temas[0]] || null) : null;
      const o = p.orcamento || {};
      const tot = o.totais || {};
      return { p: p, idx: idx, ies: p.ies, tema: tema, valor: num(tot.total), cotas: num(o.cotas && o.cotas.total), temOrc: !!p.orcamento };
    });
    modPpgs.forEach(function (m) { if (m.tema) m.tema.ppgs.push(m); });
    modTemas.forEach(function (m) {
      const siglas = [];
      m.ppgs.forEach(function (x) { if (siglas.indexOf(x.ies) < 0) siglas.push(x.ies); });
      m.nIes = (Array.isArray(m.t.ies_participantes) && m.t.ies_participantes.length) ? m.t.ies_participantes.length : siglas.length;
    });
    const maxPpg = Math.max.apply(null, [1].concat(modPpgs.map(function (m) { return m.valor; })));
    const somaPpgs = modPpgs.reduce(function (s, m) { return s + m.valor; }, 0);

    // As instituicoes: os PPGs (do menor para o maior valor, a ordem da
    // faixa), a parcela do Comite Gestor por rubrica e exercicio, e o total.
    function montarIes(i, sigla) {
      const lista = modPpgs.filter(function (m) { return m.ies === sigla; })
        .sort(function (a, b) { return (a.valor - b.valor) || String(a.p.ppg).localeCompare(String(b.p.ppg)); });
      const inst = insts.find(function (x) { return x.ies === sigla; }) || null;
      const tot = inst ? A.linhaRubrica(inst.rubricas, 'Total') : null;
      const cgRub = inst ? ORDEM.map(function (k) {
        const l = A.linhaRubrica(inst.rubricas, k);
        return l && num(l.total) > 0 ? { chave: k, total: num(l.total), valores: anos.map(function (_, j) { return num(l.valores && l.valores[j]); }) } : null;
      }).filter(Boolean) : [];
      const cgTotal = tot ? num(tot.total) : cgRub.reduce(function (s, x) { return s + x.total; }, 0);
      const cgAnos = anos.map(function (_, j) {
        return tot ? num(tot.valores && tot.valores[j]) : cgRub.reduce(function (s, x) { return s + x.valores[j]; }, 0);
      });
      const somaPpg = lista.reduce(function (s, m) { return s + m.valor; }, 0);
      return {
        sigla: sigla,
        nome: (i && i.nome) || '',
        papel: (inst && inst.papel) || (i && i.papel) || '',
        uf: (i && i.uf) || '',
        cor: corSegura(i && i.cor),
        logo: (i && i.logo) || '',
        id: slug(sigla),
        ppgs: lista,
        somaPpg: somaPpg,
        cgTotal: cgTotal,
        cgRub: cgRub,
        cgAnos: cgAnos,
        total: somaPpg + cgTotal,
      };
    }
    const modIes = ies.map(function (i) { return montarIes(i, i.sigla); });
    // PPG de sigla fora de r.ies (nao deve acontecer): ganha uma linha propria no fim.
    const soltas = [];
    modPpgs.forEach(function (m) { if (!iesDe[m.ies] && soltas.indexOf(m.ies) < 0) soltas.push(m.ies); });
    soltas.forEach(function (s) { modIes.push(montarIes(null, s)); });
    const maxIes = Math.max.apply(null, [1].concat(modIes.map(function (d) { return d.total; })));
    const chavesCG = ORDEM.filter(function (k) { return modIes.some(function (d) { return d.cgRub.some(function (x) { return x.chave === k; }); }); });

    // Fatos do cabecalho.
    const ufs = [];
    ies.forEach(function (i) { if (i.uf && ufs.indexOf(i.uf) < 0) ufs.push(i.uf); });
    const bolsasRede = grupos.find(function (g) { return g.chave === 'rede'; }) || null;
    const exterior = bolsasRede ? (bolsasRede.destinos || []).find(function (d) { return d.chave === 'exterior'; }) : null;

    /* ================= pecas ================= */

    function sw(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function pontoLeg(cor) { return '<span class="orc-pt-leg" style="--cor:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function badgeTema(m) {
      if (!m) return '<span class="orc-tbadge orc-tbadge-vazio" aria-hidden="true">-</span>';
      return '<span class="orc-tbadge" style="--cor:' + esc(m.cor) + '" title="' + esc(m.t.tema) + '">T' + esc(m.numero) + '</span>';
    }
    function notaDe(p) {
      const nc = A.corNota(p.nota);
      return '<span class="orc-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" title="Nota CAPES ' + esc(p.nota || 'não informada') + '">' + esc(p.nota || '-') + '</span>';
    }
    function nomePpg(m) {
      return m.temOrc
        ? '<button type="button" class="orc-ppg" data-ppg="' + m.idx + '" aria-haspopup="dialog">' + esc(m.p.ppg) + '</button>'
        : '<span class="orc-ppg-txt">' + esc(m.p.ppg) + '</span>';
    }
    const CHEV = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
      + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
    function botaoAlterna(idAlvo, abre, fecha, classe) {
      return '<button type="button" class="orc-botao' + (classe ? ' ' + classe : '') + '" aria-expanded="false" aria-controls="' + esc(idAlvo) + '">'
        + '<span class="orc-botao-abre">' + esc(abre) + '</span><span class="orc-botao-fecha">' + esc(fecha) + '</span>' + CHEV + '</button>';
    }
    /** Uma tabela: cab[0] e o rotulo da coluna das linhas. */
    function tabela(id, legendaTxt, cab, linhas, aberta) {
      return '<div' + (id ? ' id="' + esc(id) + '"' : '') + ' class="orc-rolagem"' + (aberta ? '' : ' hidden') + '><table class="orc-tabela"><caption class="orc-sr">' + esc(legendaTxt) + '</caption>'
        + '<thead><tr>' + cab.map(function (c, i) { return '<th scope="col"' + (i === 0 ? ' class="orc-td-rot"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>'
        + linhas.map(function (l) {
          return '<tr' + (l.total ? ' class="orc-tr-total"' : '') + '><th scope="row" class="orc-td-rot">' + esc(l.rotulo) + '</th>'
            + l.celulas.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
        }).join('')
        + '</tbody></table></div>';
    }
    /** Uma pilha horizontal de segmentos proporcionais, com dica em cada um. */
    function pilha(segs, classe) {
      return '<div class="orc-pilha' + (classe ? ' ' + classe : '') + '" aria-hidden="true">' + segs.map(function (s) {
        return '<span style="flex-grow:' + (s.valor / 1e3).toFixed(2) + ';background:' + esc(s.cor) + '" data-dica="' + esc(s.dica) + '"></span>';
      }).join('') + '</div>';
    }
    /** Um bloco de composicao: titulo, pilha e legenda com valor e porcentagem. */
    function composicao(titulo, segs, todo, nota) {
      const rotulo = segs.map(function (s) { return s.nome + ' ' + pctTxt(s.valor, todo); }).join(', ');
      return '<div class="orc-comp">'
        + '<h3 class="orc-rotulo">' + esc(titulo) + '</h3>'
        + '<div role="img" aria-label="' + esc(rotulo) + '">' + pilha(segs.map(function (s) { return { valor: s.valor, cor: s.cor, dica: s.nome + ': ' + fmtMoeda(s.valor) + ' (' + pctTxt(s.valor, todo) + ')' }; }), 'orc-pilha-comp') + '</div>'
        + '<ul class="orc-comp-leg">' + segs.map(function (s) {
          return '<li>' + sw(s.cor) + '<span class="orc-comp-nome">' + esc(s.nome) + (s.sub ? '<small>' + esc(s.sub) + '</small>' : '') + '</span>'
            + '<strong>' + esc(fmtMoeda(s.valor)) + '</strong><span class="orc-comp-pct">' + pctTxt(s.valor, todo) + '</span></li>';
        }).join('') + '</ul>'
        + (nota ? '<p class="orc-comp-nota">' + esc(nota) + '</p>' : '')
        + '</div>';
    }

    /* ---------- 1. heroi ---------- */

    const periodo = nAnos ? (nAnos === 1 ? String(anos[0]) : anos[0] + ' a ' + anos[nAnos - 1]) : '';
    const mHero = /^(R\$)\s(.+?)\s(mi|mil)$/.exec(fmtCompacto(total));
    const heroiNum = mHero
      ? '<span class="orc-heroi-moeda">' + esc(mHero[1]) + '</span>' + esc(mHero[2]) + '<span class="orc-heroi-unid">' + esc(mHero[3]) + '</span>'
      : esc(fmtCompacto(total));

    const frases = [];
    if (temas.length && totalTemas) {
      frases.push('Os ' + plural(temas.length, 'tema recebe', 'temas recebem') + ' ' + fmtCompacto(totalTemas) + ' (' + pctTxt(totalTemas, total) + ')'
        + (anosTemas ? ', de ' + anosTemas : '') + '; o Comitê Gestor, ' + fmtCompacto(totalCG) + ' (' + pctTxt(totalCG, total) + ')' + (anosCG ? ', de ' + anosCG : '') + '.');
    }
    const maior = modIes.slice().sort(function (a, b) { return b.total - a.total; })[0];
    if (maior && modIes.length > 1) {
      frases.push(maior.sigla + (maior.papel === 'coordenadora' ? ', coordenadora,' : '') + ' reúne ' + fmtInt(maior.ppgs.length) + ' dos ' + fmtInt(ppgs.length)
        + ' programas e ' + fmtCompacto(maior.total) + ' entre programas e Comitê Gestor; cada uma das outras ' + fmtInt(modIes.length - 1) + ' fica entre '
        + fmtCompacto(Math.min.apply(null, modIes.filter(function (d) { return d !== maior; }).map(function (d) { return d.total; }))) + ' e '
        + fmtCompacto(Math.max.apply(null, modIes.filter(function (d) { return d !== maior; }).map(function (d) { return d.total; }))) + '.');
    }

    const fatos = [
      plural(ies.length, 'instituição', 'instituições') + (ufs.length ? ' em ' + plural(ufs.length, 'estado', 'estados') : ''),
      plural(ppgs.length, 'programa de pós-graduação', 'programas de pós-graduação'),
      plural(temas.length, 'tema', 'temas'),
    ];
    if (bolsasRede) fatos.push(plural(bolsasRede.cotas, 'cota de bolsa', 'cotas de bolsa') + (exterior ? ', ' + fmtInt(exterior.cotas) + ' no exterior' : ''));

    const heroi = '<header class="orc-heroi">'
      + '<div class="orc-heroi-esq">'
      + '<h2 class="orc-rotulo">Orçamento aprovado da Rede' + (periodo ? ' · ' + esc(periodo) : '') + '</h2>'
      + '<p class="orc-heroi-num">' + heroiNum + '</p>'
      + '<p class="orc-heroi-exato">' + esc(fmtMoeda(total)) + (nAnos ? ' em ' + esc(plural(nAnos, 'exercício', 'exercícios')) : '') + '</p>'
      + '<p class="orc-fatos">' + fatos.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</p>'
      + (frases.length ? '<p class="orc-leitura">' + esc(frases.join(' ')) + '</p>' : '')
      + '</div>'
      + '<div class="orc-heroi-dir">'
      + composicao('Composição por rubrica', rubricas.map(function (x) { return { nome: nomeDe(x.chave), cor: corDe(x.chave), valor: x.total }; }), total, '')
      + composicao('Temas e Comitê Gestor', [
        { nome: plural(temas.length, 'tema', 'temas'), sub: anosTemas, cor: 'var(--orc-acento)', valor: totalTemas },
        { nome: 'Comitê Gestor', sub: anosCG, cor: 'var(--orc-neutro)', valor: totalCG },
      ], total, '')
      + '</div>'
      + '</header>';

    /* ---------- 2. legenda dos temas, que e filtro ---------- */

    const filtro = '<section class="orc-filtro" aria-labelledby="orc-filtro-tit">'
      + '<div class="orc-filtro-cab">'
      + '<h3 id="orc-filtro-tit" class="orc-rotulo">Cor do ponto: o tema do programa</h3>'
      + '<p class="orc-sub">Toque num tema para destacar os programas dele nas ' + esc(plural(modIes.length, 'instituição', 'instituições')) + '. Toque de novo para desfazer.</p>'
      + '</div>'
      + '<div class="orc-filtro-botoes" role="group" aria-label="Destacar programas por tema">'
      + modTemas.map(function (m) {
        return '<button type="button" class="orc-tema-filtro" aria-pressed="false" data-tema="' + esc(m.numero) + '" style="--cor:' + esc(m.cor) + '">'
          + pontoLeg(m.cor)
          + '<span class="orc-tema-filtro-txt"><span class="orc-tema-filtro-nome">' + esc(m.t.tema) + '</span>'
          + '<span class="orc-tema-filtro-meta">' + esc(plural(m.ppgs.length, 'programa', 'programas')) + ' · ' + esc(fmtCompacto(m.total)) + '</span></span>'
          + '</button>';
      }).join('')
      + '</div>'
      + '<div class="orc-filtro-rodape">'
      + '<p class="orc-filtro-estado" aria-live="polite"></p>'
      + '<button type="button" class="orc-botao orc-filtro-limpar" hidden>Mostrar todos</button>'
      + '</div>'
      + '</section>';

    /* ---------- 3. uma linha por instituicao ---------- */

    const marcas = marcasDe(maxPpg);
    function eixoRot(classe) {
      return '<div class="orc-eixo ' + classe + '" aria-hidden="true">' + marcas.map(function (v) {
        return '<span style="left:' + (v / maxPpg * 100).toFixed(2) + '%">' + (v === 0 ? '0' : esc(mi(v, 1, 1))) + '</span>';
      }).join('') + '</div>';
    }

    function faixa(d) {
      const grade = marcas.map(function (v) {
        const x = (v / maxPpg * 100).toFixed(2) + '%';
        return '<line x1="' + x + '" x2="' + x + '" y1="0" y2="100%"></line>';
      }).join('');
      const pontos = d.ppgs.map(function (m) {
        const t = m.tema;
        const l1 = m.p.ppg;
        const l2 = [d.sigla, m.p.nota ? 'nota ' + m.p.nota : '', t ? 'T' + t.numero + ' ' + t.t.tema : ''].filter(Boolean).join(' · ');
        const l3 = fmtMoeda(m.valor) + (periodoPpg ? ' em ' + periodoPpg : '') + (m.cotas ? ' · ' + plural(m.cotas, 'cota de bolsa', 'cotas de bolsa') : '');
        return '<button type="button" class="orc-pt" data-ppg="' + m.idx + '" data-tema="' + (t ? esc(t.numero) : '0') + '"'
          + ' data-x="' + (m.valor / maxPpg).toFixed(5) + '" style="--cor:' + esc(t ? t.cor : 'var(--orc-neutro)') + '"'
          + ' aria-label="' + esc(l1 + ', ' + l2 + ', ' + l3 + '. Abre o orçamento do programa.') + '" aria-haspopup="dialog"'
          + ' data-dica="' + esc(l1) + '" data-dica-sub="' + esc(l2 + '. ' + l3) + '"></button>';
      }).join('');
      const vals = d.ppgs.map(function (m) { return m.valor; });
      const rotulo = d.sigla + ': ' + plural(d.ppgs.length, 'programa', 'programas')
        + (vals.length ? ', de ' + fmtMoeda(Math.min.apply(null, vals)) + ' a ' + fmtMoeda(Math.max.apply(null, vals)) + (periodoPpg ? ' em ' + periodoPpg : '') : '')
        + '. Cada ponto é um programa; use Tab para percorrê-los.';
      return '<div class="orc-faixa-wrap"><div class="orc-faixa" role="group" aria-label="' + esc(rotulo) + '">'
        + '<div class="orc-pts" data-ies="' + esc(d.id) + '">'
        + '<svg class="orc-faixa-grade" aria-hidden="true" focusable="false" width="100%" height="100%">' + grade
        + '<line class="orc-faixa-meio" x1="0" x2="100%" y1="50%" y2="50%"></line></svg>'
        + pontos
        + '</div>'
        + eixoRot('orc-eixo-baixo')
        + '</div></div>';
    }

    function totais(d) {
      const w = (d.total / maxIes * 100).toFixed(2);
      const rotulo = d.sigla + ': programas ' + fmtMoeda(d.somaPpg) + ', Comitê Gestor ' + fmtMoeda(d.cgTotal) + ', total ' + fmtMoeda(d.total);
      return '<div class="orc-ies-tot">'
        + '<dl class="orc-tot-lista">'
        + '<div><dt>' + sw(d.cor) + esc(plural(d.ppgs.length, 'programa', 'programas')) + '</dt><dd data-dica="' + esc('Soma do rateio dos programas: ' + fmtMoeda(d.somaPpg)) + '">' + esc(fmtCompacto(d.somaPpg)) + '</dd></div>'
        + '<div><dt>' + sw('var(--orc-neutro)') + 'Comitê Gestor</dt><dd data-dica="' + esc('Comitê Gestor: ' + fmtMoeda(d.cgTotal)) + '">' + esc(fmtCompacto(d.cgTotal)) + '</dd></div>'
        + '<div class="orc-tot-soma"><dt>Total</dt><dd data-dica="' + esc('Total: ' + fmtMoeda(d.total)) + '">' + esc(fmtCompacto(d.total)) + '</dd></div>'
        + '</dl>'
        + '<div class="orc-barra2" role="img" aria-label="' + esc(rotulo) + '"><div class="orc-barra2-fill" style="width:' + w + '%">'
        + (d.somaPpg > 0 ? '<span style="flex-grow:' + (d.somaPpg / 1e3).toFixed(2) + ';background:' + esc(d.cor) + '" data-dica="' + esc(d.sigla + ' · programas: ' + fmtMoeda(d.somaPpg)) + '"></span>' : '')
        + (d.cgTotal > 0 ? '<span style="flex-grow:' + (d.cgTotal / 1e3).toFixed(2) + ';background:var(--orc-neutro)" data-dica="' + esc(d.sigla + ' · Comitê Gestor: ' + fmtMoeda(d.cgTotal)) + '"></span>' : '')
        + '</div></div>'
        + '<p class="orc-ies-destaque" hidden></p>'
        + botaoAlterna('orc-det-' + d.id, 'Detalhes', 'Fechar detalhes', 'orc-ies-mais')
        + '</div>';
    }

    function detalhe(d) {
      const linhas = d.cgRub.map(function (x) { return { rotulo: nomeDe(x.chave), celulas: x.valores.map(fmtMoeda).concat([fmtMoeda(x.total)]) }; });
      if (d.cgRub.length) linhas.push({ rotulo: 'Total', total: true, celulas: d.cgAnos.map(fmtMoeda).concat([fmtMoeda(d.cgTotal)]) });
      const lista = d.ppgs.slice().reverse().map(function (m) {
        return '<li>' + badgeTema(m.tema) + notaDe(m.p) + nomePpg(m) + '<span class="orc-ppg-val">' + esc(fmtCompacto(m.valor)) + '</span></li>';
      }).join('');
      return '<div id="orc-det-' + esc(d.id) + '" class="orc-ies-detalhe" hidden>'
        + '<div class="orc-det-cg">'
        + '<h4 class="orc-rotulo">Comitê Gestor · ' + esc(d.sigla) + ' · por rubrica e exercício</h4>'
        + (d.cgRub.length
          ? '<p class="orc-sub">' + esc(fmtMoeda(d.cgTotal) + ', ' + pctTxt(d.cgTotal, totalCG) + ' do Comitê Gestor' + (intervalo(anos, d.cgAnos) ? ', de ' + intervalo(anos, d.cgAnos) : '') + '.') + '</p>'
            + tabela('', 'Comitê Gestor em ' + d.sigla + ', por rubrica e exercício, em reais', ['Rubrica'].concat(anos.map(String), ['Total']), linhas, true)
          : '<p class="orc-sub">Sem parcela no Comitê Gestor.</p>')
        + '</div>'
        + '<div class="orc-det-ppgs">'
        + '<h4 class="orc-rotulo">' + esc(plural(d.ppgs.length, 'programa', 'programas')) + (periodoPpg ? ' · orçamento de ' + esc(periodoPpg) : '') + ' · do maior para o menor</h4>'
        + '<p class="orc-sub">Rateio estimado por programa; o nome abre o orçamento dele por exercício.</p>'
        + '<ol class="orc-ppg-lista">' + lista + '</ol>'
        + '</div>'
        + '</div>';
    }

    const linhasIes = modIes.map(function (d) {
      return '<li class="orc-ies" id="orc-ies-' + esc(d.id) + '" style="--ies:' + esc(d.cor) + '">'
        + '<div class="orc-ies-linha">'
        + '<div class="orc-ies-id">'
        + (d.logo ? '<span class="orc-logo"><img src="' + esc(d.logo) + '" alt="" height="36" loading="lazy"></span>' : '<span class="orc-logo orc-logo-vazio" aria-hidden="true"></span>')
        + '<div class="orc-ies-nome"><strong>' + esc(d.sigla) + '</strong>'
        + '<span class="orc-ies-papel">' + esc([NOME_PAPEL[d.papel] || d.papel, d.uf].filter(Boolean).join(' · ')) + '</span>'
        + (d.nome ? '<small>' + esc(d.nome) + '</small>' : '')
        + '</div></div>'
        + faixa(d)
        + totais(d)
        + '</div>'
        + detalhe(d)
        + '</li>';
    }).join('');

    const iesSecao = '<section class="orc-bloco orc-ies-secao" aria-labelledby="orc-ies-tit">'
      + '<div class="orc-bloco-cab"><div>'
      + '<p class="orc-rotulo">Por instituição</p>'
      + '<h2 id="orc-ies-tit" class="orc-bloco-titulo">O que cada instituição recebe</h2>'
      + '<p class="orc-sub">Cada ponto é um programa de pós-graduação, na cor do tema, posicionado pelo orçamento' + (periodoPpg ? ' de ' + esc(periodoPpg) : '') + ' (rateio estimado). '
      + 'À direita, a soma dos programas, a parcela do Comitê Gestor e o total da instituição, na mesma escala para ' + (modIes.length === 1 ? 'a' : 'as ' + esc(fmtInt(modIes.length))) + '. Passe o mouse ou toque num ponto para ver o programa; clique para abrir o orçamento dele.</p>'
      + '</div></div>'
      + '<div class="orc-ies-cabecalho" aria-hidden="true">'
      + '<span class="orc-cab-col">Instituição</span>'
      + '<span class="orc-cab-col orc-cab-eixo"><span class="orc-cab-txt">Orçamento por programa' + (periodoPpg ? ', ' + esc(periodoPpg) : '') + ', em R$ milhões</span>' + eixoRot('orc-eixo-cima') + '</span>'
      + '<span class="orc-cab-col">Programas + Comitê Gestor' + (periodo ? ', ' + esc(periodo) : '') + '</span>'
      + '</div>'
      + '<ol class="orc-ies-lista">' + linhasIes + '</ol>'
      + '<p class="orc-ies-rodape">' + esc('Soma dos programas: ' + fmtMoeda(somaPpgs) + '. Comitê Gestor: ' + fmtMoeda(totalCG) + '. ') + '<span class="orc-ies-rodape-nota">' + esc('O rateio por programa é estimado e pode diferir em centavos ou no ajuste de bolsas do total por tema (' + fmtMoeda(totalTemas) + ').') + '</span></p>'
      + '</section>';

    /* ---------- 4. exercicios ---------- */

    const maxAno = Math.max.apply(null, [1].concat(totalAno));
    const anosHtml = anos.map(function (ano, i) {
      const segs = ORDEM.map(function (k) { return { k: k, v: porAno[k][i] }; }).filter(function (s) { return s.v > 0; });
      const h = (totalAno[i] / maxAno * 100).toFixed(2);
      return '<li class="orc-ano">'
        + '<span class="orc-ano-total">' + esc(fmtCompacto(totalAno[i])) + '</span>'
        + '<div class="orc-ano-plot" aria-hidden="true"><div class="orc-ano-col" style="--h:' + h + '%">'
        + segs.map(function (s) {
          return '<span style="flex-grow:' + (s.v / 1e4).toFixed(3) + ';background:' + esc(corDe(s.k)) + '" data-dica="' + esc(ano + ' · ' + nomeDe(s.k) + ': ' + fmtMoeda(s.v)) + '"></span>';
        }).join('')
        + '</div></div>'
        + '<span class="orc-ano-rot">' + esc(ano) + '</span>'
        + '<dl class="orc-ano-partes">'
        + '<div><dt>Temas</dt><dd' + (temasAno[i] ? '' : ' class="orc-zero"') + '>' + esc(temasAno[i] ? fmtCompacto(temasAno[i]) : 'sem valor') + '</dd></div>'
        + '<div><dt>Comitê Gestor</dt><dd' + (cgAno[i] ? '' : ' class="orc-zero"') + '>' + esc(cgAno[i] ? fmtCompacto(cgAno[i]) : 'sem valor') + '</dd></div>'
        + '</dl>'
        + '</li>';
    }).join('');
    const soComite = anos.filter(function (_, i) { return temasAno[i] <= 0 && totalAno[i] > 0; });
    const subAnos = 'O total de cada ano, empilhado por rubrica.'
      + (soComite.length ? ' Em ' + listar(soComite.map(String)) + ' só o Comitê Gestor tem orçamento.' : '')
      + (anosTemas ? ' Os temas têm valor de ' + anosTemas + '.' : '');
    const anosSecao = '<section class="orc-bloco orc-anos" aria-labelledby="orc-anos-tit">'
      + '<div class="orc-bloco-cab"><div>'
      + '<p class="orc-rotulo">Por exercício</p>'
      + '<h2 id="orc-anos-tit" class="orc-bloco-titulo">Quando o dinheiro entra</h2>'
      + '<p class="orc-sub">' + esc(subAnos) + '</p>'
      + '</div>' + botaoAlterna('orc-tab-anos', 'Ver a tabela', 'Ocultar a tabela') + '</div>'
      + '<ul class="orc-legenda" aria-label="Legenda das rubricas">' + ORDEM.map(function (k) { return '<li>' + sw(corDe(k)) + esc(nomeDe(k)) + '</li>'; }).join('') + '</ul>'
      + '<ol class="orc-anos-lista" aria-label="' + esc('Orçamento por exercício: ' + anos.map(function (ano, i) { return ano + ' ' + fmtMoeda(totalAno[i]); }).join('; ')) + '">' + anosHtml + '</ol>'
      + tabela('orc-tab-anos', 'Orçamento por exercício e rubrica, em reais',
        ['Rubrica'].concat(anos.map(String), ['Total']),
        ORDEM.map(function (k) {
          const linha = porAno[k];
          return { rotulo: nomeDe(k), celulas: linha.map(fmtMoeda).concat([fmtMoeda(linha.reduce(function (s, v) { return s + v; }, 0))]) };
        }).concat([
          { rotulo: plural(temas.length, 'Tema', 'Temas'), celulas: temasAno.map(fmtMoeda).concat([fmtMoeda(totalTemas)]) },
          { rotulo: 'Comitê Gestor', celulas: cgAno.map(fmtMoeda).concat([fmtMoeda(totalCG)]) },
          { rotulo: 'Total', total: true, celulas: totalAno.map(fmtMoeda).concat([fmtMoeda(total)]) },
        ]), false)
      + '</section>';

    /* ---------- 5. os temas, com os PPGs por instituicao ---------- */

    function grupoIes(d, lista) {
      return '<div class="orc-grupo">'
        + '<h4 class="orc-grupo-cab">' + sw(d.cor) + esc(d.sigla) + '<span class="orc-grupo-n">' + esc(plural(lista.length, 'PPG', 'PPGs')) + '</span></h4>'
        + '<ul class="orc-grupo-ppgs">' + lista.map(function (m) {
          return '<li>' + notaDe(m.p) + nomePpg(m) + '<span class="orc-ppg-val">' + esc(fmtCompacto(m.valor)) + '</span></li>';
        }).join('') + '</ul>'
        + '</div>';
    }

    const temasHtml = modTemas.map(function (m) {
      const id = 'orc-tema-' + m.numero;
      const t = m.t;
      const chips = anos.map(function (ano, i) {
        return m.valores[i] > 0 ? '<span class="orc-chip"><span class="orc-chip-ano">' + esc(ano) + '</span>' + esc(fmtCompacto(m.valores[i])) + '</span>' : '';
      }).join('');
      const grupos2 = modIes.filter(function (d) { return m.ppgs.some(function (x) { return x.ies === d.sigla; }); })
        .map(function (d) { return grupoIes(d, m.ppgs.filter(function (x) { return x.ies === d.sigla; }).slice().sort(function (a, b) { return b.valor - a.valor; })); }).join('');
      let bolsasHtml = '';
      if (m.bolsas) {
        const b = m.bolsas;
        const minuscula = function (s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); };
        const mods = (b.modalidades || []).map(function (x) { return fmtInt(x.cotas) + ' ' + minuscula(x.nome || x.chave); });
        const dest = (b.destinos || []).map(function (x) { return fmtInt(x.cotas) + ' ' + minuscula(x.nome || x.chave); });
        bolsasHtml = '<div class="orc-tema-bolsas"><dt>Cotas de bolsa</dt><dd><strong>' + esc(fmtInt(b.cotas)) + '</strong> ' + esc(fmtMoeda(b.valor))
          + (mods.length ? '<small>' + esc(mods.join(', ')) + '</small>' : '') + (dest.length ? '<small>' + esc(dest.join(' e ')) + '</small>' : '') + '</dd></div>';
      }
      const meta = [
        { rot: 'Programas', val: fmtInt(m.ppgs.length) },
        { rot: 'Instituições', val: fmtInt(m.nIes) },
        { rot: 'ODS', val: fmtInt((t.ods || []).length) },
        { rot: 'Políticas públicas', val: fmtInt((t.politicas || []).length) },
      ];
      return '<article class="orc-tema" style="--cor:' + esc(m.cor) + '">'
        + '<h3 class="orc-tema-h"><button type="button" class="orc-tema-btn" aria-expanded="false" aria-controls="' + id + '">'
        + pontoLeg(m.cor)
        + '<span class="orc-tema-nome">' + esc(t.tema) + '<small>' + (t.coordenador ? 'Coordenação: ' + esc(t.coordenador) + ' · ' : '') + esc(plural(m.ppgs.length, 'programa', 'programas')) + ' em ' + esc(plural(m.nIes, 'instituição', 'instituições')) + '</small></span>'
        + '<span class="orc-tema-anos">' + chips + '</span>'
        + '<strong class="orc-tema-total">' + esc(fmtMoeda(m.total)) + '<small>' + pctTxt(m.total, totalTemas) + ' dos temas</small></strong>'
        + CHEV
        + '</button></h3>'
        + '<div class="orc-tema-comp">'
        + pilha(m.rubricas.map(function (x) { return { valor: x.total, cor: corDe(x.chave), dica: t.tema + ' · ' + nomeDe(x.chave) + ': ' + fmtMoeda(x.total) + ' (' + pctTxt(x.total, m.total) + ')' }; }), 'orc-pilha-tema')
        + '<ul class="orc-tema-comp-vals">' + m.rubricas.map(function (x) {
          return '<li>' + sw(corDe(x.chave)) + esc(nomeDe(x.chave)) + ' <strong>' + esc(fmtMoeda(x.total)) + '</strong> <span>' + pctTxt(x.total, m.total) + '</span></li>';
        }).join('') + '</ul>'
        + '</div>'
        + '<div id="' + id + '" class="orc-tema-corpo" hidden>'
        + '<dl class="orc-tema-meta">' + meta.map(function (f) { return '<div><dt>' + esc(f.rot) + '</dt><dd>' + esc(f.val) + '</dd></div>'; }).join('') + bolsasHtml + '</dl>'
        + '<div class="orc-tema-ies">' + grupos2 + '</div>'
        + '</div>'
        + '</article>';
    }).join('');

    const temasSecao = '<section class="orc-bloco orc-temas" aria-labelledby="orc-temas-tit">'
      + '<div class="orc-bloco-cab"><div>'
      + '<p class="orc-rotulo">Os temas</p>'
      + '<h2 id="orc-temas-tit" class="orc-bloco-titulo">Valores por tema e os programas de cada um</h2>'
      + '<p class="orc-sub">' + esc(plural(temas.length, 'tema soma', 'temas somam') + ' ' + fmtMoeda(totalTemas) + ', ' + pctTxt(totalTemas, total) + ' da Rede' + (anosTemas ? ', de ' + anosTemas : '') + '. Abra um tema para ver as bolsas e os programas por instituição; o nome do programa abre o orçamento dele.') + '</p>'
      + '</div></div>'
      + '<div class="orc-temas-lista">' + temasHtml + '</div>'
      + '</section>';

    /* ---------- rodape ---------- */

    const rodape = '<p class="orc-fonte">' + (r.fonte ? '<strong>Fonte:</strong> ' + esc(r.fonte) + '. ' : '') + esc(ppgsOrc.nota || '') + (ppgsOrc.fonte ? ' <strong>Rateio por programa:</strong> ' + esc(ppgsOrc.fonte) + '.' : '') + '</p>';

    raiz.innerHTML = heroi + filtro + iesSecao + anosSecao + temasSecao + rodape;

    /* ================= comportamento ================= */

    /* A faixa de pontos: posicao horizontal pelo valor, fileira pela
       sobreposicao. Recalculada na largura real, a cada mudanca de tamanho. */
    function dispor(pts) {
      const w = pts.clientWidth;
      if (!w) return;
      const bs = Array.prototype.slice.call(pts.querySelectorAll('.orc-pt'));
      const ultimo = [];   // o ultimo x colocado em cada fileira
      let maxK = 0;
      bs.forEach(function (b) {
        const x = Number(b.getAttribute('data-x')) * w;
        let k = 0;
        while (k < ultimo.length && x - ultimo[k] < FOLGA) k++;
        ultimo[k] = x;
        b._fileira = k;
        if (k > maxK) maxK = k;
      });
      // Numero impar de fileiras: a pilha fica centrada na linha do meio.
      let n = Math.max(MIN_FILEIRAS, maxK + 1);
      if (n % 2 === 0) n++;
      const altura = n * PASSO + 2 * MARGEM;
      const centro = altura / 2;
      pts.style.height = altura + 'px';
      bs.forEach(function (b) {
        const k = b._fileira;
        // fileira k -> deslocamento 0, -1, +1, -2, +2 ... passos
        const desl = k === 0 ? 0 : (k % 2 ? -1 : 1) * Math.ceil(k / 2) * PASSO;
        b.style.left = (Number(b.getAttribute('data-x')) * 100).toFixed(3) + '%';
        b.style.top = (centro + desl) + 'px';
      });
    }
    const faixas = Array.prototype.slice.call(raiz.querySelectorAll('.orc-pts'));
    faixas.forEach(dispor);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(function (entradas) { entradas.forEach(function (e) { dispor(e.target); }); });
      faixas.forEach(function (p) { ro.observe(p); });
    } else {
      window.addEventListener('resize', function () { faixas.forEach(dispor); });
    }

    // Blocos, detalhes e tabelas sob demanda: todo botao com aria-controls alterna o alvo.
    raiz.querySelectorAll('button[aria-controls]').forEach(function (b) {
      b.addEventListener('click', function () {
        const alvo = document.getElementById(b.getAttribute('aria-controls'));
        if (!alvo) return;
        const aberto = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        alvo.hidden = aberto;
        const tema = b.closest('.orc-tema');
        if (tema) tema.classList.toggle('orc-aberto', !aberto);
        const linha = b.closest('.orc-ies');
        if (linha) linha.classList.toggle('orc-aberto', !aberto);
      });
    });

    // O nome do PPG (e o ponto da faixa) abre a caixa do orcamento dele; o foco volta ao botao.
    raiz.querySelectorAll('[data-ppg]').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = ppgs[Number(b.getAttribute('data-ppg'))];
        if (p) A.abrirPopupPpg(r, p, b);
      });
    });

    // A legenda dos temas e filtro: cada botao alterna o tema; sem nenhum
    // pressionado, todos os pontos aparecem.
    const ativos = [];
    const limpar = raiz.querySelector('.orc-filtro-limpar');
    const estado = raiz.querySelector('.orc-filtro-estado');
    function aplicarFiltro() {
      const todos = ativos.length === 0;
      raiz.classList.toggle('orc-filtrando', !todos);
      raiz.querySelectorAll('.orc-pt').forEach(function (b) {
        b.classList.toggle('orc-pt-fora', !todos && ativos.indexOf(b.getAttribute('data-tema')) < 0);
      });
      raiz.querySelectorAll('.orc-tema-filtro').forEach(function (b) {
        b.setAttribute('aria-pressed', ativos.indexOf(b.getAttribute('data-tema')) >= 0 ? 'true' : 'false');
      });
      let nTotal = 0;
      modIes.forEach(function (d) {
        const el = raiz.querySelector('#orc-ies-' + d.id + ' .orc-ies-destaque');
        if (!el) return;
        if (todos) { el.hidden = true; el.textContent = ''; return; }
        const sel = d.ppgs.filter(function (m) { return m.tema && ativos.indexOf(String(m.tema.numero)) >= 0; });
        const v = sel.reduce(function (s, m) { return s + m.valor; }, 0);
        nTotal += sel.length;
        el.hidden = false;
        el.textContent = sel.length ? 'Em destaque: ' + plural(sel.length, 'programa', 'programas') + ', ' + fmtCompacto(v) : 'Nenhum programa no destaque';
      });
      if (limpar) limpar.hidden = todos;
      if (estado) {
        estado.textContent = todos ? '' : 'Em destaque: ' + listar(modTemas.filter(function (m) { return ativos.indexOf(String(m.numero)) >= 0; }).map(function (m) { return m.t.tema; }))
          + ' (' + plural(nTotal, 'programa', 'programas') + ').';
      }
    }
    raiz.querySelectorAll('.orc-tema-filtro').forEach(function (b) {
      b.addEventListener('click', function () {
        const k = b.getAttribute('data-tema');
        const i = ativos.indexOf(k);
        if (i >= 0) ativos.splice(i, 1); else ativos.push(k);
        aplicarFiltro();
      });
    });
    if (limpar) limpar.addEventListener('click', function () { ativos.length = 0; aplicarFiltro(); });

    // Dica ao passar o ponteiro (ou ao focar um ponto da faixa): so reforco,
    // todo valor tambem esta em texto, em rotulo acessivel ou na tabela.
    const dica = document.createElement('div');
    dica.className = 'orc-dica';
    dica.setAttribute('aria-hidden', 'true');
    dica.hidden = true;
    raiz.appendChild(dica);
    function mostrarDica(alvo) {
      const sub = alvo.getAttribute('data-dica-sub');
      dica.textContent = '';
      const t = document.createElement('strong');
      t.textContent = alvo.getAttribute('data-dica');
      dica.appendChild(t);
      if (sub) { const s = document.createElement('span'); s.textContent = sub; dica.appendChild(s); }
      dica.hidden = false;
      const rr = raiz.getBoundingClientRect();
      const tr = alvo.getBoundingClientRect();
      const w = dica.offsetWidth;
      let x = tr.left - rr.left + tr.width / 2 - w / 2;
      x = Math.max(0, Math.min(x, raiz.clientWidth - w));
      dica.style.left = x + 'px';
      dica.style.top = (tr.top - rr.top - 8) + 'px';
    }
    function esconderDica() { dica.hidden = true; }
    raiz.addEventListener('pointerover', function (e) {
      const alvo = e.target && e.target.closest ? e.target.closest('[data-dica]') : null;
      if (alvo && raiz.contains(alvo)) mostrarDica(alvo);
    });
    raiz.addEventListener('pointerout', function (e) {
      const alvo = e.target && e.target.closest ? e.target.closest('[data-dica]') : null;
      if (!alvo) return;
      if (e.relatedTarget && alvo.contains(e.relatedTarget)) return;
      esconderDica();
    });
    raiz.addEventListener('focusin', function (e) {
      const alvo = e.target && e.target.closest ? e.target.closest('.orc-pt[data-dica]') : null;
      if (alvo) mostrarDica(alvo); else esconderDica();
    });
    raiz.addEventListener('focusout', function (e) {
      if (e.target && e.target.closest && e.target.closest('.orc-pt')) esconderDica();
    });
    raiz.querySelectorAll('.orc-faixa-wrap').forEach(function (w) { w.addEventListener('scroll', esconderDica, { passive: true }); });
  };
})();
