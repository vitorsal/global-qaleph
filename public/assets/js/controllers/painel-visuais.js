/* ======================================================================
   painel-visuais.js — os blocos visuais do painel.

   Quatro blocos de leitura rápida:

     1. KPIs            o dinheiro da Rede em quatro números
     2. Mapa            onde estão as instituições, e de que tamanho
     3. Comitê Gestor   a barra de cada IES, partida por rubrica
     4. Tema ano a ano  o que cada tema tem em cada exercício

   Mora fora de `painel.js` de propósito. Aquele arquivo é a leitura das
   coleções, o radar das sete dimensões e as tabelas; estes blocos são
   apresentação, dependem de SVG próprio e de um mapa baixado, e misturá-los
   dobraria o tamanho de um arquivo que já tem 1.600 linhas. O acoplamento é
   uma linha só: `renderAll()` chama `window.CGT_PAINEL_VISUAIS.render(estado)`
   depois de montar o resto.

   O globo NÃO está aqui. Esteve, em faixa e depois em janela inteira, até a
   abertura pública da rede (`/{rede}`, em /redes/index.html) assumir esse
   papel — é lá que o hero com as logos da rede vive. O painel é a tela de
   trabalho de quem já entrou, e abre direto no que interessa.
   ====================================================================== */
(function () {
  'use strict';

  const { esc, fmtMoeda } = window.CGT;

  /**
   * Cor de cada instituição, por posição.
   *
   * Por POSIÇÃO e não por sigla: cada rede cliente tem outras instituições, e
   * uma tabela de siglas só serviria a esta. A ordem vem de `diagnostico.ordem`
   * — a mesma que ordena as IES em todas as telas —, então a cor de cada uma
   * não muda de uma visita para a outra. É a MESMA paleta de
   * `automacao/carga-proposta/montar.py` (que a grava em `publico/resumo`) e,
   * por ela, da abertura pública: a UFG tem a mesma cor nas duas telas.
   */
  const PALETA = ['#2E7D32', '#5DCAA5', '#F0997B', '#85B7EB', '#EF9F27', '#AFA9EC',
                  '#5E35B1', '#00ACC1', '#F4511E', '#43A047'];

  const RUBRICA_NOME = {
    missoes_trabalho: 'Missões',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  /** A ordem em que as rubricas se empilham, e as três do Comitê Gestor. */
  const RUBRICAS_CG = ['missoes_trabalho', 'acoes_institucionais', 'bolsas'];
  const COR_RUBRICA = {
    missoes_trabalho: '#2E7D32',
    acoes_institucionais: '#C8A951',
    manutencao_projetos: '#8D6E63',
    bolsas: '#1E88E5',
  };

  /* ---------- Utilitários ---------- */

  function el(id) { return document.getElementById(id); }

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function soma(lista, campo) {
    return lista.reduce((s, x) => s + num(x && x[campo]), 0);
  }

  function pct(a, b) {
    const d = num(b);
    return d > 0 ? Math.round((num(a) / d) * 100) : 0;
  }

  function clampPct(v) {
    return Math.max(0, Math.min(100, num(v)));
  }

  /** `R$ 62,39 mi` — o número que cabe num cartão, não o extenso. */
  function curto(v) {
    const n = num(v);
    if (Math.abs(n) >= 1e6) return 'R$ ' + (n / 1e6).toFixed(2).replace('.', ',') + ' mi';
    if (Math.abs(n) >= 1e3) return 'R$ ' + (n / 1e3).toFixed(1).replace('.', ',') + ' mil';
    return fmtMoeda ? fmtMoeda(n) : 'R$ ' + n.toFixed(2).replace('.', ',');
  }

  /**
   * O tema escuro, lido do mesmo lugar que o resto do sistema.
   *
   * A marca é a CLASSE `darkmode` no <html>, posta por `theme.js` — não um
   * atributo `data-theme`, que este sistema não usa em lugar nenhum. É a
   * mesma função que `painel.js` tem como `isDark()`, palavra por palavra:
   * duas respostas diferentes para "está escuro?" na mesma tela dariam um
   * radar escuro ao lado de um mapa claro.
   *
   * (O cabeçalho de `theme.js` ainda fala em `filter: invert(90%)`. Não é o
   * que acontece: `style-global.css` redefine os tokens de cor inteiros sob
   * `html.darkmode`. O comentário envelheceu; o código é que vale.)
   */
  /**
   * O tema é SÓ a classe `darkmode` no <html> (theme.js). Sem consultar
   * `prefers-color-scheme`: sistema operacional escuro com site claro
   * receberia as cores do tema errado em tudo o que é pintado por JS.
   */
  function escuro() {
    return document.documentElement.classList.contains('darkmode');
  }

  /**
   * As IES da rede, na ordem e com a cor de cada uma.
   *
   * Sai de `diagnostico`, que é onde uma instituição existe — a mesma lista que
   * o resto do painel usa. PPG conta o que está em `ppgs[]`.
   */
  function instituicoes(estado) {
    const lista = (estado.ies || []).slice().sort((a, b) => {
      const oa = a && a.ordem != null ? Number(a.ordem) : 99;
      const ob = b && b.ordem != null ? Number(b.ordem) : 99;
      if (oa !== ob) return oa - ob;
      return String((a && a.sigla) || '').localeCompare(String((b && b.sigla) || ''), 'pt-BR');
    });
    return lista.map((d, i) => ({
      sigla: String(d.sigla || d.ies || '').trim(),
      papel: String(d.papel || '').trim(),
      uf: String(d.uf || '').trim().toUpperCase(),
      municipio: String(d.municipio || '').trim(),
      ppgs: Array.isArray(d.ppgs) ? d.ppgs.length : 0,
      // `nota` é número de 3 a 7; o conceito da Quadrienal pode ser 'A', que
      // não cabe num campo numérico e por isso mora em `conceito_quadrienal`
      // (ver SCHEMA.md). Lendo só `nota`, o PPG conceito A sumia da contagem
      // e a soma das notas não fechava com o total de PPGs da legenda.
      notas: Array.isArray(d.ppgs)
        ? d.ppgs.map(p => (p && (p.nota != null && p.nota !== '' ? p.nota : p.conceito_quadrienal)))
        : [],
      cor: PALETA[i % PALETA.length],
    })).filter(x => x.sigla);
  }

  /* ============================================================
   * 1. KPIs — o dinheiro da Rede em quatro números
   * ============================================================ */

  /**
   * O total do programa são as linhas de escopo `tema`; o envelope do Comitê
   * Gestor é o escopo `ies`, e ele tem cartão próprio em vez de entrar na
   * soma. É a mesma separação que a proposta faz entre os itens 6.3.2 e 6.3.3,
   * e a que o painel já adota nas duas tabelas de orçamento.
   */
  function renderKpis(estado) {
    const alvo = el('pn-vis-kpis');
    const secao = el('pn-vis-kpis-secao');
    if (!alvo) return;
    const orc = estado.orcamento || [];
    // Rede sem orçamento lançado: a faixa some, em vez de mostrar quatro
    // cartões zerados que parecem dado e não são.
    if (!orc.length) { alvo.innerHTML = ''; if (secao) secao.hidden = true; return; }
    if (secao) secao.hidden = false;

    const porTema = orc.filter(o => o && o.escopo === 'tema');
    const porIes = orc.filter(o => o && o.escopo === 'ies');
    const base = porTema.length ? porTema : porIes;

    const aprovado = soma(base, 'aprovado');
    const executado = soma(base, 'executado');
    const disponivel = aprovado - executado;
    const cg = soma(porIes, 'aprovado');

    const anos = Array.from(new Set(orc.map(o => o && o.exercicio).filter(Boolean)))
      .map(Number).filter(Number.isFinite).sort();
    const faixa = anos.length ? anos[0] + ' a ' + anos[anos.length - 1] : '';

    const pExec = pct(executado, aprovado);
    const corExec = pExec >= 50 ? '#2E7D32' : pExec >= 25 ? '#d97706' : '#c0392b';

    const cartoes = [
      { rot: 'Orçamento total aprovado', val: curto(aprovado),
        sub: faixa ? 'Exercícios ' + faixa : '', barra: null },
      { rot: 'Executado', val: curto(executado),
        sub: pExec + '% do orçamento', barra: { v: pExec, cor: corExec } },
      { rot: 'Saldo disponível', val: curto(disponivel),
        sub: (100 - pExec) + '% restante', barra: { v: 100 - pExec, cor: '#1E88E5' } },
      { rot: 'Comitê Gestor', val: curto(cg),
        sub: 'Institucional, fora do total dos temas', barra: null },
    ];

    alvo.innerHTML = cartoes.map(c =>
      '<div class="pn-kpi">'
      + '<div class="pn-kpi-rot">' + esc(c.rot) + '</div>'
      + '<strong class="pn-kpi-val">' + esc(c.val) + '</strong>'
      + (c.barra
        ? '<div class="pn-kpi-track"><div class="pn-kpi-fill" style="width:'
          + clampPct(c.barra.v) + '%;background:' + c.barra.cor + '"></div></div>'
        : '')
      + (c.sub ? '<div class="pn-kpi-sub">' + esc(c.sub) + '</div>' : '')
      + '</div>').join('');
  }


  /* ============================================================
   * 3. Comitê Gestor — a barra de cada IES, partida por rubrica
   * ============================================================ */

  function renderComite(estado) {
    const alvo = el('pn-vis-comite');
    const secao = el('pn-vis-comite-secao');
    if (!alvo) return;
    const linhas = (estado.orcamento || []).filter(o => o && o.escopo === 'ies');
    if (!linhas.length) { if (secao) secao.hidden = true; alvo.innerHTML = ''; return; }
    if (secao) secao.hidden = false;

    const cores = {};
    instituicoes(estado).forEach(function (i) { cores[i.sigla] = i.cor; });

    const porIes = {};
    linhas.forEach(function (l) {
      const sigla = String(l.ies || l.nome || '').trim();
      if (!sigla) return;
      const a = porIes[sigla] || (porIes[sigla] = { sigla, total: 0, papel: '', rub: {} });
      const v = num(l.aprovado);
      a.total += v;
      a.rub[l.rubrica] = (a.rub[l.rubrica] || 0) + v;
      if (l.papel && !a.papel) a.papel = String(l.papel);
    });

    const lista = Object.keys(porIes).map(k => porIes[k])
      .sort((a, b) => b.total - a.total);
    const maior = Math.max.apply(null, lista.map(x => x.total).concat([1]));
    const total = lista.reduce((s, x) => s + x.total, 0);

    const porRubrica = {};
    RUBRICAS_CG.concat(['manutencao_projetos']).forEach(function (r) {
      const v = lista.reduce((s, x) => s + (x.rub[r] || 0), 0);
      if (v > 0) porRubrica[r] = v;
    });

    const resumo = Object.keys(porRubrica).map(function (r) {
      return '<span class="pn-cg-chip"><i style="background:' + (COR_RUBRICA[r] || '#888')
        + '"></i>' + esc(RUBRICA_NOME[r] || r) + ' ' + esc(fmtMoeda(porRubrica[r])) + '</span>';
    }).join('') + '<span class="pn-cg-chip pn-cg-chip-total">Total '
      + esc(fmtMoeda(total)) + '</span>';

    const barras = lista.map(function (x) {
      const larguraTotal = (x.total / maior) * 100;
      const fatias = Object.keys(porRubrica).map(function (r) {
        const v = x.rub[r] || 0;
        if (!v) return '';
        return '<span class="pn-cg-fatia" style="width:' + ((v / x.total) * 100).toFixed(2)
          + '%;background:' + (COR_RUBRICA[r] || '#888') + '" title="'
          + esc((RUBRICA_NOME[r] || r) + ': ' + fmtMoeda(v)) + '"></span>';
      }).join('');
      return '<div class="pn-cg-linha">'
        + '<span class="pn-cg-sigla"><i class="pn-leg-bola" style="background:'
        + (cores[x.sigla] || '#888') + '"></i>' + esc(x.sigla) + '</span>'
        + '<span class="pn-cg-track">'
        + '<span class="pn-cg-barra" style="width:' + clampPct(larguraTotal) + '%">'
        + fatias + '</span></span>'
        + '<span class="pn-cg-val">' + esc(fmtMoeda(x.total)) + '</span>'
        + '</div>';
    }).join('');

    alvo.innerHTML = '<div class="pn-cg-resumo">' + resumo + '</div>'
      + '<div class="pn-cg-barras">' + barras + '</div>';
  }

  /* ============================================================
   * 4. Tema ano a ano
   * ============================================================ */

  /**
   * O que cada tema tem em cada exercício.
   *
   * A tabela de orçamento do painel já diz quanto cada tema tem no total; o que
   * ela não diz é COMO isso se distribui no tempo — e o teto é anual, o
   * remanejamento entre exercícios é vedado, então é o ano que decide o que dá
   * para gastar. Daí o bloco.
   */
  function renderTemaAno(estado) {
    const alvo = el('pn-vis-tema-ano');
    const secao = el('pn-vis-tema-ano-secao');
    if (!alvo) return;
    const linhas = (estado.orcamento || []).filter(o => o && o.escopo === 'tema');
    if (!linhas.length) { if (secao) secao.hidden = true; alvo.innerHTML = ''; return; }
    if (secao) secao.hidden = false;

    const anos = Array.from(new Set(linhas.map(l => Number(l.exercicio))))
      .filter(Number.isFinite).sort();

    const porTema = {};
    linhas.forEach(function (l) {
      const nome = String(l.tema || l.nome || '').trim();
      if (!nome) return;
      const t = porTema[nome] || (porTema[nome] = { nome, total: 0, ano: {}, rub: {}, coord: '' });
      const v = num(l.aprovado);
      t.total += v;
      t.ano[Number(l.exercicio)] = (t.ano[Number(l.exercicio)] || 0) + v;
      t.rub[l.rubrica] = (t.rub[l.rubrica] || 0) + v;
      if (l.coordenador && !t.coord) t.coord = String(l.coordenador);
    });

    const lista = Object.keys(porTema).map(k => porTema[k]).sort((a, b) => b.total - a.total);
    const maior = Math.max.apply(null, lista.map(t => t.total).concat([1]));

    alvo.innerHTML = lista.map(function (t, i) {
      const idp = 'pn-tema-ano-' + i;
      const anosHtml = anos.map(function (a) {
        return '<span class="pn-ta-ano"><b>' + a + '</b> ' + esc(fmtMoeda(t.ano[a] || 0)) + '</span>';
      }).join('');
      const rubHtml = Object.keys(t.rub).filter(r => t.rub[r] > 0).map(function (r) {
        return '<span class="pn-cg-chip"><i style="background:' + (COR_RUBRICA[r] || '#888')
          + '"></i>' + esc(RUBRICA_NOME[r] || r) + ' ' + esc(fmtMoeda(t.rub[r])) + '</span>';
      }).join('');
      return '<div class="pn-ta-item">'
        + '<button type="button" class="pn-ta-cab" aria-expanded="false" aria-controls="' + idp + '">'
        + '<span class="pn-ta-nome">' + esc(t.nome)
        + (t.coord ? '<small>Coord.: ' + esc(t.coord) + '</small>' : '') + '</span>'
        + '<span class="pn-ta-val">' + esc(fmtMoeda(t.total)) + '</span>'
        + '<i class="pn-ta-seta" aria-hidden="true"></i>'
        + '</button>'
        + '<div class="pn-ta-track"><div class="pn-ta-fill" style="width:'
        + clampPct((t.total / maior) * 100) + '%"></div></div>'
        + '<div class="pn-ta-anos">' + anosHtml + '</div>'
        + '<div class="pn-ta-corpo" id="' + idp + '" hidden>' + rubHtml + '</div>'
        + '</div>';
    }).join('');

    alvo.querySelectorAll('.pn-ta-cab').forEach(function (b) {
      b.addEventListener('click', function () {
        const aberto = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
        const corpo = document.getElementById(b.getAttribute('aria-controls'));
        if (corpo) corpo.hidden = aberto;
      });
    });
  }

  /* ============================================================
   * Fachada
   * ============================================================ */

  function render(estado) {
    if (!estado) return;
    try { renderKpis(estado); } catch (e) { console.warn('[CGT] KPIs:', e); }
    try { renderComite(estado); } catch (e) { console.warn('[CGT] Comitê Gestor:', e); }
    try { renderTemaAno(estado); } catch (e) { console.warn('[CGT] tema por ano:', e); }
  }

  window.CGT_PAINEL_VISUAIS = { render };
})();
