
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  const { esc, fmtMoeda } = window.CGT;

  const PALETA = ['#0f172a', '#1e293b', '#334155', '#475569', '#64748b', '#94a3b8',
                  '#0f172a', '#1e293b', '#334155', '#475569'];

  const RUBRICA_NOME = {
    missoes_trabalho: tr('Missões'),
    acoes_institucionais: tr('Ações institucionais'),
    manutencao_projetos: tr('Manutenção de projetos'),
    bolsas: tr('Bolsas'),
  };

  const RUBRICAS_CG = ['missoes_trabalho', 'acoes_institucionais', 'bolsas'];
  const COR_RUBRICA = {
    missoes_trabalho: '#94a3b8',
    acoes_institucionais: '#64748b',
    manutencao_projetos: '#475569',
    bolsas: '#1e293b',
  };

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

  function curto(v) {
    const n = num(v);
    if (Math.abs(n) >= 1e6) return tr('R$ %{valor} mi', { valor: (n / 1e6).toFixed(2).replace('.', ',') });
    if (Math.abs(n) >= 1e3) return tr('R$ %{valor} mil', { valor: (n / 1e3).toFixed(1).replace('.', ',') });
    return fmtMoeda ? fmtMoeda(n) : 'R$ ' + n.toFixed(2).replace('.', ',');
  }

  function escuro() {
    return document.documentElement.classList.contains('darkmode');
  }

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

      notas: Array.isArray(d.ppgs)
        ? d.ppgs.map(p => (p && (p.nota != null && p.nota !== '' ? p.nota : p.conceito_quadrienal)))
        : [],
      cor: PALETA[i % PALETA.length],
    })).filter(x => x.sigla);
  }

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
    }).join('') + '<span class="pn-cg-chip pn-cg-chip-total">' + tr('Total %{valor}', { valor: esc(fmtMoeda(total)) }) + '</span>';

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
        + (t.coord ? '<small>' + tr('Coord.: %{coord}', { coord: esc(t.coord) }) + '</small>' : '') + '</span>'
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

  const _cacheBaseline = {};

  async function obterBaselineAuditavel(rede, ies) {
    const r = rede || (window.CGT_ROTAS && window.CGT_ROTAS.rede()) || (window.CGT && window.CGT.REDE) || 'gaia';
    const chave = r + '|' + (ies || '*');
    if (_cacheBaseline[chave]) return _cacheBaseline[chave];

    const token = localStorage.getItem('cgt_token');
    const headers = token ? { Authorization: 'Bearer ' + token } : {};
    const qs = ies && ies !== 'consolidado' ? ('?ies=' + encodeURIComponent(ies)) : '';
    try {
      const resp = await fetch('/api/indicadores/' + encodeURIComponent(r) + '/baseline-items' + qs, {
        headers,
        credentials: 'include',
      });
      if (!resp.ok) return null;
      const itens = await resp.json();
      if (!Array.isArray(itens) || !itens.length) return null;

      const porDimensao = {};
      for (let d = 1; d <= 7; d++) {
        const sub = itens.filter(it => Number(it.dimensao) === d && it.valor !== null);
        const media = sub.length
          ? Math.round(sub.reduce((acc, it) => acc + Number(it.valor || 0), 0) / sub.length)
          : 0;
        const anos = Array.from(new Set(sub.map(it => it.ano_referencia).filter(Boolean))).sort();
        const comprovados = sub.filter(it => !!it.arquivo_id).length;
        porDimensao[d] = {
          dimensao: d,
          valor: media,
          qtd_itens: sub.length,
          anos,
          comprovados,
          itens: sub,
        };
      }
      const vals7 = [1, 2, 3, 4, 5, 6, 7].map(d => porDimensao[d].valor);
      const resultado = { itens, porDimensao, vals7, auditavel: true };
      _cacheBaseline[chave] = resultado;
      return resultado;
    } catch (_) {
      return null;
    }
  }

  function render(estado) {
    if (!estado) return;
    try { renderComite(estado); } catch (e) { console.warn('[CGT] Comitê Gestor:', e); }
    try { renderTemaAno(estado); } catch (e) { console.warn('[CGT] tema por ano:', e); }
  }

  window.CGT_PAINEL_VISUAIS = { render, obterBaselineAuditavel };
})();
