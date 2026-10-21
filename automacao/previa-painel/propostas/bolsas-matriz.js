/* bolsas-matriz.js: proposta "Matriz", para a visualização do painel
   "Para onde vão as bolsas?" na abertura pública da rede (prévia local,
   20/10/2026).

   Uma matriz viva (heatmap com números): linhas = as modalidades de bolsa,
   da maior para a menor em cotas na Rede; colunas = o Comitê Gestor e os
   temas, mais a coluna Toda a Rede, separada por fundo e respiro, que NÃO
   entra na escala de cor (rede = comitê + temas; nunca se soma rede com os
   recortes). Cada célula traz o número de cotas sempre visível e um fundo
   em cinco degraus de um verde só (limites lineares calculados do maior
   valor fora da coluna da Rede); zero é um tracinho sem fundo. O rodapé
   soma cada coluna em cotas e valor compacto.
     - Passar o mouse ou focar uma célula abre a caixa de informação padrão
       (ab-info) com modalidade, recorte, cotas, valor (compacto e exato) e
       as duas participações; um clique fixa, outro fecha, Esc fecha.
     - Clicar no nome de uma modalidade ou de um recorte realça a linha ou
       a coluna (classe CSS, aria-pressed); Esc ou novo clique desfaz.
   Escolhas documentadas:
     - Moldura: api.painel com a classe ab-painel-largo, destaque à direita,
       como a produção.
     - Celular (390px): rolagem interna SÓ da área da tabela, com a coluna
       das modalidades fixa (sticky); preferida aos cartões por modalidade
       para a matriz continuar sendo matriz.
     - Cores: pintura por CHAVE de modalidade via custom properties
       (--bolsa-*), nunca por índice; os degraus de calor reaproveitam os
       da proposta Matriz do orçamento, com contraste conferido nos dois
       temas; no escuro o verde do doutorado sanduíche clareia como o site
       faz com --mapa-raio.
   Tudo vem de `publico/resumo` (r.analises.bolsas); nada é lido de coleção
   e nenhum número fica escrito no código. Sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas.matriz; entra por
   ?bolsas=matriz. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas = window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas || {};

  /** "Tema 2" para a chave tema-2; o nome completo vai no title e no aria. */
  function rotuloCurto(g) {
    if (!g) return '';
    return g.chave && String(g.chave).indexOf('tema-') === 0 ? 'Tema ' + String(g.chave).slice(5) : g.nome;
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas['matriz'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtInt = api.fmtInt, plural = api.plural;
    const fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;

    raiz.classList.add('ab-bolsas-matriz');

    const a = (r && r.analises) || {};
    const b = a.bolsas || {};
    const grupos = b.grupos || [];
    if (!grupos.length) { raiz.innerHTML = ''; return; }

    // O período, como painelBolsas monta: os anos das próprias cotas e, na
    // falta deles, os exercícios do orçamento.
    const anosB = (b.anos && b.anos.length) ? b.anos : ((r && r.anos) || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';

    // rede = comitê + temas: a coluna Toda a Rede sai do grupo `rede` e os
    // recortes são todos os demais, na ordem em que vierem.
    const rede = grupos.find(function (g) { return g && g.chave === 'rede'; }) || null;
    const partes = grupos.filter(function (g) { return g && g.chave !== 'rede'; });
    if (!partes.length) { raiz.innerHTML = ''; return; }

    function modDe(g, chave) {
      return ((g && g.modalidades) || []).find(function (m) { return m && m.chave === chave; }) || null;
    }

    // As linhas: as modalidades da Rede por cotas, decrescente (sanduíche
    // primeiro no dado de hoje). Se algum recorte trouxer uma modalidade que
    // a Rede não listou (defensivo), ela entra no fim com a soma das partes.
    const linhas = ((rede && rede.modalidades) || []).slice()
      .sort(function (x, y) { return num(y.cotas) - num(x.cotas) || num(y.valor) - num(x.valor); })
      .map(function (m) { return { chave: m.chave, nome: m.nome, cotas: num(m.cotas), valor: num(m.valor) }; });
    partes.forEach(function (g) {
      (g.modalidades || []).forEach(function (m) {
        if (!m || linhas.some(function (l) { return l.chave === m.chave; })) return;
        let c = 0, v = 0;
        partes.forEach(function (p) {
          const x = modDe(p, m.chave);
          if (x) { c += num(x.cotas); v += num(x.valor); }
        });
        linhas.push({ chave: m.chave, nome: m.nome, cotas: c, valor: v });
      });
    });
    if (!linhas.length) { raiz.innerHTML = ''; return; }

    const redeNome = rede ? rede.nome : 'Toda a Rede';
    const redeCotas = rede ? num(rede.cotas) : partes.reduce(function (s, g) { return s + num(g.cotas); }, 0);
    const redeValor = rede ? num(rede.valor) : partes.reduce(function (s, g) { return s + num(g.valor); }, 0);

    // As células [linha][coluna]; a última coluna é a da Rede (fora da escala).
    const celulas = linhas.map(function (l) {
      const fila = partes.map(function (g) {
        const m = modDe(g, l.chave);
        return m ? { cotas: num(m.cotas), valor: num(m.valor) } : null;
      });
      fila.push({ cotas: l.cotas, valor: l.valor, rede: true });
      return fila;
    });

    // A escala: cinco degraus lineares até o maior valor FORA da coluna da
    // Rede. Os limites saem do dado; nada fica fixo no código.
    let teto = 1;
    celulas.forEach(function (fila) {
      fila.forEach(function (c) { if (c && !c.rede && c.cotas > teto) teto = c.cotas; });
    });
    const lims = [1, 2, 3, 4, 5].map(function (i) { return Math.ceil(teto * i / 5); });
    function degrau(v) {
      for (let i = 0; i < 5; i++) { if (v <= lims[i]) return i + 1; }
      return 5;
    }

    function pc(parte, todo) { return todo ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x) { return num(x).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%'; }
    /** A cor da modalidade SEMPRE pela chave (token no CSS), nunca por índice. */
    function corMod(chave) {
      return 'var(--bolsa-' + String(chave).replace(/[^A-Za-z0-9_-]/g, '') + ', var(--uc-primary))';
    }

    /* ---------- A tabela ---------- */
    let cab = '<tr><th scope="col" class="mz-canto">Modalidade</th>';
    partes.forEach(function (g, j) {
      cab += '<th scope="col" class="mz-th-col" data-c="' + j + '" title="' + esc(g.nome) + '">'
        + '<button type="button" class="mz-col-btn" data-c="' + j + '" aria-pressed="false"'
        // O nome acessível contém o rótulo visível (WCAG 2.5.3): quem usa
        // controle por voz diz "Tema 1", não o nome por extenso.
        + ' aria-label="' + esc('Realçar a coluna ' + rotuloCurto(g) + (rotuloCurto(g) === g.nome ? '' : ', ' + g.nome)) + '">' + esc(rotuloCurto(g)) + '</button></th>';
    });
    cab += '<th scope="col" class="mz-total mz-total-cab" title="' + esc(redeNome + ': soma dos recortes') + '">' + esc(redeNome) + '</th></tr>';

    const corpoLinhas = linhas.map(function (l, i) {
      let tr = '<tr><th scope="row" class="mz-th-linha" data-l="' + i + '">'
        + '<button type="button" class="mz-nome-btn" data-l="' + i + '" aria-pressed="false"'
        + ' aria-label="' + esc('Realçar a linha da modalidade ' + l.nome) + '">'
        + '<span class="mz-chip" style="background:' + corMod(l.chave) + '" aria-hidden="true"></span>'
        + '<span class="mz-nome-txt">' + esc(l.nome) + '</span></button></th>';
      celulas[i].forEach(function (c, j) {
        const ehRede = !!(c && c.rede);
        const grpNome = ehRede ? redeNome : partes[j].nome;
        if (!c || !c.cotas) {
          tr += '<td class="mz-cel mz-zero' + (ehRede ? ' mz-total' : '') + '" data-l="' + i + '" data-c="' + j + '"'
            + ' title="' + esc('Sem cotas de ' + l.nome + ' em ' + grpNome) + '">'
            + '<span aria-hidden="true">-</span><span class="mz-sr">Sem cotas</span></td>';
          return;
        }
        const n = ehRede ? 0 : degrau(c.cotas);
        tr += '<td class="mz-cel' + (ehRede ? ' mz-total' : '') + '" data-l="' + i + '" data-c="' + j + '">'
          + '<button type="button" class="mz-cel-btn ' + (n ? 'mz-n' + n : 'mz-btn-total') + '" data-l="' + i + '" data-c="' + j + '"'
          + ' title="' + esc(l.nome + ' em ' + grpNome + ': ' + fmtMoeda(c.valor)) + '"'
          + ' aria-label="' + esc(l.nome + ', ' + grpNome + ': ' + plural(c.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(c.valor)) + '">'
          + fmtInt(c.cotas) + '</button></td>';
      });
      return tr + '</tr>';
    }).join('');

    let pe = '<tr><th scope="row" class="mz-pe-nome"><b>Total</b><small>cotas · valor</small></th>';
    partes.forEach(function (g, j) {
      pe += '<td data-c="' + j + '" title="' + esc(g.nome + ': ' + fmtMoeda(g.valor)) + '">'
        + '<b>' + fmtInt(g.cotas) + '</b><small>' + esc(fmtCompacto(g.valor)) + '</small></td>';
    });
    pe += '<td class="mz-total" title="' + esc(redeNome + ': ' + fmtMoeda(redeValor)) + '">'
      + '<b>' + fmtInt(redeCotas) + '</b><small>' + esc(fmtCompacto(redeValor)) + '</small></td></tr>';

    const tabela = '<div class="mz-rolagem" tabindex="0" role="region"'
      + ' aria-label="' + esc('Matriz de cotas por modalidade e recorte; tabela com rolagem horizontal em tela estreita') + '">'
      + '<table class="mz-tabela">'
      + '<caption class="mz-sr">' + esc('Cotas de bolsa por modalidade (linhas) e recorte (colunas). A última coluna, ' + redeNome + ', é a soma dos recortes e fica fora da escala de cor.') + '</caption>'
      + '<thead>' + cab + '</thead><tbody>' + corpoLinhas + '</tbody><tfoot>' + pe + '</tfoot></table></div>';

    /* ---------- Legendas: a escala e os nomes dos temas ---------- */
    let escala = '<p class="mz-escala"><span class="mz-escala-rotulo">Cotas por célula</span>'
      + '<span class="mz-passo"><i class="mz-leg mz-leg-zero" aria-hidden="true">-</i>sem cotas</span>';
    let lo = 1;
    lims.forEach(function (hi, i) {
      if (hi < lo) return; // teto pequeno: degrau sem faixa própria não aparece
      escala += '<span class="mz-passo"><i class="mz-leg mz-leg-n' + (i + 1) + '" aria-hidden="true"></i>'
        + fmtInt(lo) + (hi > lo ? ' a ' + fmtInt(hi) : '') + '</span>';
      lo = hi + 1;
    });
    escala += '</p>';

    const soTemas = partes.filter(function (g) { return g.chave && String(g.chave).indexOf('tema-') === 0; });
    const legTemas = soTemas.length
      ? '<p class="mz-temas">' + soTemas.map(function (g) {
        return '<b>' + esc(rotuloCurto(g)) + '</b> ' + esc(g.nome);
      }).join(' · ') + '</p>'
      : '';

    const dica = 'Passe o mouse ou toque numa célula: a caixa mostra cotas e valor; um clique fixa, outro fecha. '
      + 'Clique no nome de uma modalidade ou de um recorte para realçar a linha ou a coluna; Esc desfaz.';

    /* ---------- O destaque: a leitura da matriz, toda calculada ---------- */
    const topo = linhas[0];
    const parte10 = topo && redeCotas ? Math.round(10 * topo.cotas / redeCotas) : 0;
    let maxCel = null;
    linhas.forEach(function (l, i) {
      partes.forEach(function (g, j) {
        const c = celulas[i][j];
        if (c && c.cotas && (!maxCel || c.cotas > maxCel.cotas)) maxCel = { cotas: c.cotas, mod: l.nome, grp: g.nome };
      });
    });
    const destaque = {
      icone: 'fi-rr-graduation-cap', numero: fmtInt(redeCotas), unidade: ' cotas',
      texto: fmtCompacto(redeValor) + ' em toda a Rede. '
        + (topo && parte10 ? parte10 + ' em cada 10 são de ' + topo.nome.toLowerCase() + '. ' : '')
        + (maxCel ? 'A célula mais cheia da matriz é ' + maxCel.mod + ' em ' + maxCel.grp + ': '
          + plural(maxCel.cotas, 'cota', 'cotas') + '.' : ''),
    };

    raiz.innerHTML = api.painel({
      id: 'painel-bolsas', classe: 'ab-painel-largo', tag: 'Bolsas',
      icone: '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>',
      titulo: 'Para onde vão as bolsas?',
      medida: 'Cada linha é uma modalidade e cada coluna um recorte: o número é a quantidade de cotas e o fundo da célula escurece com ela. '
        + 'A coluna ' + redeNome + ', à parte, é a soma dos recortes.',
      corpo: tabela + api.slotInfo(dica) + escala + legTemas,
      destaque: destaque,
      fonte: 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.',
    });

    /* ---------- A caixa de informação (padrão ab-info, conteúdo próprio) ---------- */
    const tabelaEl = raiz.querySelector('.mz-tabela');
    const slot = raiz.querySelector('.ab-info-slot');
    const info = slot ? slot.querySelector('.ab-info') : null;
    const dicaEl = slot ? slot.querySelector('.ab-info-dica') : null;
    let fixa = null;

    function dadosDe(btn) {
      const i = Number(btn.getAttribute('data-l')), j = Number(btn.getAttribute('data-c'));
      const l = linhas[i], c = (celulas[i] || [])[j];
      if (!l || !c) return null;
      const ehRede = !!c.rede;
      const g = ehRede ? null : partes[j];
      return {
        modChave: l.chave, modNome: l.nome, modTotal: l.cotas,
        ehRede: ehRede,
        grpNome: ehRede ? redeNome : g.nome,
        grpCurto: ehRede ? redeNome : rotuloCurto(g),
        grpCotas: ehRede ? redeCotas : num(g.cotas),
        cotas: c.cotas, valor: c.valor,
      };
    }
    function conteudo(d) {
      const recorte = d.ehRede
        ? '<b>' + esc(d.grpNome) + '</b> · soma dos recortes'
        : (d.grpCurto !== d.grpNome ? '<b>' + esc(d.grpCurto) + '</b> · ' + esc(d.grpNome) : '<b>' + esc(d.grpNome) + '</b>');
      const participacao = d.ehRede
        ? fmtPct(pc(d.cotas, redeCotas)) + ' das cotas da Rede.'
        : fmtPct(pc(d.cotas, d.grpCotas)) + ' das cotas do recorte · ' + fmtPct(pc(d.cotas, d.modTotal)) + ' da modalidade na Rede.';
      return '<div class="ab-info-cab"><span class="mz-info-ponto" style="background:' + corMod(d.modChave) + '" aria-hidden="true"></span>'
        + '<b>' + esc(d.modNome) + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>'
        + '<p class="ab-info-linha">' + recorte + '</p>'
        + '<p class="ab-info-linha"><b>' + esc(plural(d.cotas, 'cota', 'cotas')) + '</b> · <b>' + esc(fmtCompacto(d.valor)) + '</b>'
        + ' <span class="mz-exato">(' + esc(fmtMoeda(d.valor)) + ')</span></p>'
        + '<p class="ab-info-linha">' + participacao + '</p>';
    }
    function mostrar(btn) {
      if (!info) return;
      const d = dadosDe(btn);
      if (!d) return;
      raiz.querySelectorAll('.mz-cel-btn.mz-ativa').forEach(function (x) { x.classList.remove('mz-ativa'); });
      btn.classList.add('mz-ativa');
      info.innerHTML = conteudo(d);
      info.style.borderLeftColor = corMod(d.modChave);
      info.classList.toggle('ab-fixa', fixa === btn);
      info.hidden = false;
      if (dicaEl) dicaEl.hidden = true;
      info.querySelector('.ab-info-fechar').addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }
    function fechar() {
      fixa = null;
      if (!info) return;
      info.hidden = true;
      info.classList.remove('ab-fixa');
      if (dicaEl) dicaEl.hidden = false;
      raiz.querySelectorAll('.mz-cel-btn.mz-ativa').forEach(function (x) { x.classList.remove('mz-ativa'); });
    }
    /** Clique, toque, Enter ou espaço: fixa a caixa nesta célula, ou fecha se já estava fixa nela. */
    function alternar(btn) {
      if (fixa === btn) { fechar(); return; }
      fixa = btn;
      mostrar(btn);
    }
    raiz.querySelectorAll('.mz-cel-btn').forEach(function (btn) {
      btn.addEventListener('mouseenter', function () { if (!fixa) mostrar(btn); });
      btn.addEventListener('mouseleave', function () { if (!fixa) fechar(); });
      btn.addEventListener('focus', function () { if (!fixa) mostrar(btn); });
      btn.addEventListener('blur', function () { if (!fixa) fechar(); });
      btn.addEventListener('click', function (e) { e.stopPropagation(); alternar(btn); });
    });

    /* ---------- O realce de linha e de coluna ---------- */
    let realce = null; // { eixo: 'l' | 'c', idx, btn }
    function aplicarRealce() {
      if (!tabelaEl) return;
      tabelaEl.classList.toggle('mz-com-realce', !!realce);
      tabelaEl.querySelectorAll('td, th').forEach(function (cel) {
        const v = realce ? cel.getAttribute('data-' + realce.eixo) : null;
        cel.classList.toggle('mz-realce', !!realce && v === String(realce.idx));
      });
      raiz.querySelectorAll('.mz-nome-btn, .mz-col-btn').forEach(function (bt) {
        bt.setAttribute('aria-pressed', realce && bt === realce.btn ? 'true' : 'false');
      });
    }
    function alternarRealce(eixo, idx, btn) {
      realce = (realce && realce.eixo === eixo && realce.idx === idx) ? null : { eixo: eixo, idx: idx, btn: btn };
      aplicarRealce();
    }
    raiz.querySelectorAll('.mz-nome-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { alternarRealce('l', Number(btn.getAttribute('data-l')), btn); });
    });
    raiz.querySelectorAll('.mz-col-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { alternarRealce('c', Number(btn.getAttribute('data-c')), btn); });
    });

    /* Clique fora fecha a caixa fixa; Esc fecha a caixa e, depois, o realce. */
    document.addEventListener('click', function (e) {
      if (fixa && tabelaEl && !tabelaEl.contains(e.target) && slot && !slot.contains(e.target)) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (info && !info.hidden) { fechar(); return; }
      if (realce) { realce = null; aplicarRealce(); }
    });
  };
})();
