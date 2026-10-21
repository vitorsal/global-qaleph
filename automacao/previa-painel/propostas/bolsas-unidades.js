/* bolsas-unidades.js: proposta E, "As 497, uma a uma", para o painel
   "Para onde vão as bolsas?" da abertura pública da rede (prévia local,
   20/10/2026).

   Gráfico de unidades (waffle): um quadradinho por cota de bolsa, 1 = 1.
   Cinco blocos, a PARTIÇÃO da Rede (Comitê Gestor e Temas 1 a 4; "Toda a
   Rede" é o título e o destaque, nunca um sexto bloco); dentro de cada
   bloco os quadradinhos vêm em ordem fixa de modalidade, pintados pelo
   mapa de cores POR CHAVE de modalidade (nunca por índice: a mesma
   modalidade tem a mesma cor em todos os blocos). Colunas de 10: cada
   coluna cheia são 10 cotas, dá para contar. A faixa fina abaixo de cada
   bloco reparte os destinos (exterior x Brasil) do próprio grupo.

   Tudo vem de `publico/resumo` (r.analises.bolsas); nada é lido de
   coleção e nenhum número fica escrito aqui. SVG inline e CSS, sem
   biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas.unidades; entra por
   ?bolsas=unidades na prévia. Em produção nada disto é carregado.

   Escolhas que fogem do padrão (documentadas):
   - Sem a classe ab-painel-largo: o waffle precisa da largura toda do
     cartão para os 52 passos de coluna; o destaque desce para baixo do
     gráfico (com largura limitada no CSS) e fecha a leitura.
   - Caixa de leitura própria em vez de api.ligarCaixaInfo: o texto da
     caixa padrão é fixo em "Em N temas do plano de ação", que não serve
     para cotas por modalidade. O padrão de interação é o mesmo (passar ou
     focar mostra, clique fixa, Esc ou clique fora fecha).
   - Foco por CONJUNTO: os quadradinhos de uma mesma modalidade num bloco
     são um só <g> focável ("N cotas de X no Tema Y"), 17 paradas de Tab
     em vez de 497; os eventos são delegados no contêiner, sem listener
     por quadradinho. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas = window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas || {};

  /** A ordem fixa das modalidades em todos os blocos e na legenda (da maior
      para a menor na Rede). Modalidade fora desta lista entra no fim, com a
      cor neutra de reserva do CSS. */
  const ORDEM = ['doutorado_sanduiche', 'prof_visitante_brasil', 'capacitacao', 'prof_visitante_senior', 'pos_doutorado'];

  /** 10 linhas sempre: uma coluna cheia são 10 cotas, em qualquer largura. */
  const LINHAS = 10;
  /** Passo (célula + vão de 2px) tentado do maior ao menor; abaixo do menor,
      os blocos empilham com o passo de celular (célula de 8px). */
  const PASSO_MAX = 16, PASSO_MIN = 9, PASSO_CELULAR = 10;
  const VAO_BLOCO = 18, BLOCO_MIN = 84;

  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas['unidades'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtInt = api.fmtInt, plural = api.plural;
    const fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;

    const bolsas = ((r || {}).analises || {}).bolsas || {};
    const grupos = bolsas.grupos || [];
    if (!grupos.length) { raiz.innerHTML = ''; return; }
    raiz.classList.add('ab-bolsas-unidades');

    /* ---------- O dado ---------- */

    function minuscula(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
    function ordemDe(chave) { const i = ORDEM.indexOf(chave); return i < 0 ? ORDEM.length : i; }
    function rotuloCurto(g) {
      return String(g.chave).indexOf('tema-') === 0 ? 'Tema ' + String(g.chave).slice(5) : g.nome;
    }

    // A partição: todo grupo que não é o total da Rede. Rede = Comitê + temas,
    // então o total NUNCA entra na soma dos blocos.
    const particao = grupos.filter(function (g) { return g && g.chave !== 'rede'; });
    const rede = grupos.filter(function (g) { return g && g.chave === 'rede'; })[0] || null;

    // Totais por modalidade somados na partição: é o reserva quando o grupo
    // "rede" não vier, e confere a legenda.
    const somaPorMod = {};
    let somaCotas = 0, somaValor = 0;
    particao.forEach(function (g) {
      somaCotas += num(g.cotas); somaValor += num(g.valor);
      (g.modalidades || []).forEach(function (m) {
        if (!m || !m.chave) return;
        const o = somaPorMod[m.chave] = somaPorMod[m.chave] || { chave: m.chave, nome: m.nome, cotas: 0, valor: 0 };
        o.cotas += num(m.cotas); o.valor += num(m.valor);
      });
    });
    const totalRede = rede ? num(rede.cotas) : somaCotas;
    const valorRede = rede ? num(rede.valor) : somaValor;

    // As modalidades da legenda: as que aparecem em qualquer grupo, na ordem
    // fixa, com o total na Rede (do grupo rede; na falta dele, da soma).
    const legendaMods = (function () {
      const vistos = {}, lista = [];
      function anotar(m) {
        if (!m || !m.chave || vistos[m.chave]) return;
        vistos[m.chave] = true;
        lista.push({ chave: m.chave, nome: m.nome });
      }
      ((rede && rede.modalidades) || []).forEach(anotar);
      particao.forEach(function (g) { (g.modalidades || []).forEach(anotar); });
      lista.sort(function (a, b) { return ordemDe(a.chave) - ordemDe(b.chave); });
      return lista.map(function (m) {
        const doRede = ((rede && rede.modalidades) || []).filter(function (x) { return x.chave === m.chave; })[0];
        const fonte = doRede || somaPorMod[m.chave] || {};
        return { chave: m.chave, nome: m.nome, cotas: num(fonte.cotas), valor: num(fonte.valor) };
      });
    })();

    // Um bloco por grupo da partição: modalidades na ordem fixa e o número de
    // colunas que os quadradinhos pedem.
    const blocos = particao.map(function (g) {
      const mods = (g.modalidades || []).slice().sort(function (a, b) { return ordemDe(a.chave) - ordemDe(b.chave); });
      const celulas = mods.reduce(function (s, m) { return s + Math.max(0, Math.round(num(m.cotas))); }, 0);
      return { g: g, curto: rotuloCurto(g), mods: mods, celulas: celulas, colunas: Math.max(1, Math.ceil(celulas / LINHAS)) };
    });

    // O período vem dos anos das próprias cotas; na falta deles, dos
    // exercícios do orçamento (mesma regra do painel de produção).
    const anos = (bolsas.anos && bolsas.anos.length) ? bolsas.anos : ((r && r.anos) || []);
    const periodo = anos.length ? ', ' + anos[0] + ' a ' + anos[anos.length - 1] : '';

    /* ---------- O cartão ---------- */

    const legendaHtml = '<div class="wfl-legenda" role="group" aria-label="Modalidades de bolsa; clique numa para realçar nos blocos">'
      + legendaMods.map(function (m) {
        return '<button type="button" class="wfl-leg-btn" data-mod="' + esc(m.chave) + '" aria-pressed="false"'
          + ' title="' + esc(m.nome + ': ' + plural(m.cotas, 'cota', 'cotas') + ' na Rede, ' + fmtCompacto(m.valor)) + '">'
          + '<span class="wfl-cor" data-mod="' + esc(m.chave) + '" aria-hidden="true"></span>'
          + '<span class="wfl-leg-nome">' + esc(m.nome) + '</span>'
          + '<b class="wfl-leg-num">' + esc(fmtInt(m.cotas)) + '</b>'
          + '</button>';
      }).join('') + '</div>';

    const corpo = '<div class="wfl-caixa"></div>'
      + '<div class="wfl-info-slot">'
      + '<p class="ab-nota wfl-dica">Cada quadradinho é uma cota; uma coluna cheia são 10. Passe o mouse, toque ou navegue por Tab até um conjunto da mesma cor para ler a modalidade; um clique fixa a leitura. Na legenda, um clique realça a modalidade em todos os blocos; outro desfaz.</p>'
      + '<div class="wfl-info" role="status" aria-live="polite" hidden></div>'
      + '</div>';

    const maiorMod = legendaMods.reduce(function (m, x) { return (!m || x.cotas > m.cotas) ? x : m; }, null);
    const parte = (maiorMod && totalRede) ? Math.round(10 * maiorMod.cotas / totalRede) : 0;
    const destinosRede = ((rede && rede.destinos) || []).map(function (d) {
      return fmtInt(d.cotas) + ' ' + minuscula(d.nome);
    }).join(' e ');

    raiz.innerHTML = api.painel({
      id: 'painel-bolsas', tag: 'Bolsas',
      icone: '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>',
      titulo: 'Para onde vão as bolsas?',
      medida: 'Cada quadradinho é uma cota de bolsa: a cor diz a modalidade e cada bloco é uma instância de alocação (Comitê Gestor ou tema). Juntos, os blocos somam as '
        + fmtInt(totalRede) + ' cotas da Rede; a faixa fina abaixo de cada bloco separa exterior e Brasil.',
      filtroHtml: legendaHtml,
      corpo: corpo,
      destaque: {
        icone: 'fi-rr-graduation-cap', numero: fmtInt(totalRede), unidade: ' cotas',
        texto: fmtCompacto(valorRede) + ' em bolsas para toda a Rede' + periodo + '. '
          + (maiorMod && parte ? fmtInt(parte) + ' em cada 10 cotas são de ' + maiorMod.nome.toLowerCase()
            + ' (' + fmtInt(maiorMod.cotas) + ' de ' + fmtInt(totalRede) + '). ' : '')
          + (destinosRede ? 'Destino: ' + destinosRede + '.' : ''),
      },
      fonte: 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.',
    });

    /* ---------- O desenho (refeito a cada largura) ---------- */

    const caixa = raiz.querySelector('.wfl-caixa');
    const info = raiz.querySelector('.wfl-info');
    const dica = raiz.querySelector('.wfl-dica');
    let realce = null;       // chave da modalidade realçada pela legenda
    let fixa = null;         // { grupo, mod } da leitura fixada por clique
    let vivo = null;         // o conjunto mostrado ao passar ou focar
    let larguraAtual = -1;

    /** Lado a lado quando algum passo de 16 a 9 couber; senão, empilhado. */
    function medidasPara(W) {
      for (let passo = PASSO_MAX; passo >= PASSO_MIN; passo--) {
        let soma = -VAO_BLOCO;
        blocos.forEach(function (b) { soma += Math.max(b.colunas * passo, BLOCO_MIN) + VAO_BLOCO; });
        if (soma <= W) return { empilhado: false, passo: passo };
      }
      return { empilhado: true, passo: PASSO_CELULAR };
    }

    /** Os quadradinhos de um bloco: colunas de cima para baixo, conjuntos
        contíguos por modalidade, cada conjunto um <g> focável. */
    function svgBloco(b, passo) {
      const cel = passo - 2;
      const w = b.colunas * passo - 2;
      const h = LINHAS * passo - 2;
      let idx = 0, conjuntos = '';
      b.mods.forEach(function (m) {
        const n = Math.max(0, Math.round(num(m.cotas)));
        if (!n) return;
        let quadros = '';
        for (let k = 0; k < n; k++) {
          const col = Math.floor(idx / LINHAS), lin = idx % LINHAS;
          quadros += '<rect x="' + (col * passo) + '" y="' + (lin * passo) + '" width="' + cel + '" height="' + cel + '" rx="1.5"></rect>';
          idx++;
        }
        const onde = b.curto === b.g.nome ? b.g.nome : b.curto + ', ' + b.g.nome;
        conjuntos += '<g class="wfl-run" data-grupo="' + esc(b.g.chave) + '" data-mod="' + esc(m.chave) + '"'
          + ' tabindex="0" role="button" aria-label="' + esc(plural(n, 'cota', 'cotas') + ' de ' + m.nome + ' no ' + onde) + '">'
          + '<title>' + esc(m.nome + ' no ' + b.curto + ': ' + plural(n, 'cota', 'cotas') + ' · ' + fmtMoeda(num(m.valor))) + '</title>'
          + quadros + '</g>';
      });
      return '<svg class="wfl-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="group"'
        + ' aria-label="' + esc((b.curto === b.g.nome ? b.g.nome : b.curto + ', ' + b.g.nome) + ': '
          + plural(num(b.g.cotas), 'cota de bolsa', 'cotas de bolsa') + ', ' + fmtCompacto(num(b.g.valor))) + '">'
        + conjuntos + '</svg>';
    }

    /** A faixa de destinos do bloco (exterior x Brasil) com os números
        visíveis logo abaixo; a faixa em si é decorativa para o leitor de
        tela, o texto é que carrega os valores. */
    function faixaDestinos(b, wSvg) {
      const dest = (b.g.destinos || []).filter(function (d) { return d && num(d.cotas) > 0; });
      const soma = dest.reduce(function (s, d) { return s + num(d.cotas); }, 0);
      if (!dest.length || !soma) return '';
      return '<div class="wfl-dest" aria-hidden="true" style="width:' + wSvg + 'px">'
        + dest.map(function (d) {
          return '<span class="wfl-dest-seg" data-dest="' + esc(d.chave) + '" style="flex-basis:' + (num(d.cotas) / soma * 100).toFixed(2) + '%"'
            + ' title="' + esc(d.nome + ': ' + plural(d.cotas, 'cota', 'cotas')) + '"></span>';
        }).join('') + '</div>'
        + '<p class="wfl-dest-txt">' + dest.map(function (d) {
          return '<span class="wfl-dest-item"><span class="wfl-dest-ponto" data-dest="' + esc(d.chave) + '" aria-hidden="true"></span>'
            + esc(fmtInt(d.cotas) + ' ' + minuscula(d.nome)) + '</span>';
        }).join('') + '</p>';
    }

    function blocoHtml(b, passo, empilhado) {
      const wSvg = b.colunas * passo - 2;
      const estilo = empilhado ? '' : ' style="width:' + Math.max(wSvg, BLOCO_MIN) + 'px"';
      return '<div class="wfl-bloco"' + estilo + '>'
        + '<div class="wfl-bloco-cab" title="' + esc(b.g.nome + ': ' + plural(num(b.g.cotas), 'cota', 'cotas') + ', ' + fmtCompacto(num(b.g.valor))) + '">'
        + '<b class="wfl-bloco-curto">' + esc(b.curto) + '</b>'
        + (b.curto !== b.g.nome ? '<span class="wfl-bloco-nome">' + esc(b.g.nome) + '</span>' : '')
        + '<span class="wfl-bloco-cotas">' + esc(plural(num(b.g.cotas), 'cota', 'cotas')) + '</span>'
        + '</div>'
        + (b.celulas ? svgBloco(b, passo) : '<p class="ab-nota">Sem cotas de bolsa.</p>')
        + faixaDestinos(b, wSvg)
        + '</div>';
    }

    function desenhar() {
      const W = Math.max(280, Math.floor(caixa.clientWidth || 0)) || 560;
      const m = medidasPara(W);
      caixa.classList.toggle('wfl-empilhada', m.empilhado);
      caixa.innerHTML = blocos.map(function (b) { return blocoHtml(b, m.passo, m.empilhado); }).join('');
      vivo = null;
      aplicarRealce();
      if (fixa) {
        const run = acharRun(fixa.grupo, fixa.mod);
        if (run) mostrar(run, true); else fechar();
      }
    }

    function redesenhar() {
      const w = Math.floor(caixa.clientWidth || 0);
      if (w === larguraAtual) return;
      larguraAtual = w;
      desenhar();
    }

    /* ---------- A leitura de um conjunto (caixa própria, ver cabeçalho) ---------- */

    function dadoDe(gch, mch) {
      const b = blocos.filter(function (x) { return x.g.chave === gch; })[0];
      if (!b) return null;
      const m = b.mods.filter(function (x) { return x.chave === mch; })[0];
      return m ? { b: b, m: m } : null;
    }

    function conteudoInfo(gch, mch, fixada) {
      const d = dadoDe(gch, mch);
      if (!d) return '';
      const cot = Math.max(0, Math.round(num(d.m.cotas)));
      const pct = num(d.b.g.cotas) ? Math.round(100 * cot / num(d.b.g.cotas)) : 0;
      const onde = d.b.curto === d.b.g.nome ? d.b.g.nome : d.b.curto + ' · ' + d.b.g.nome;
      return '<span class="wfl-cor" data-mod="' + esc(mch) + '" aria-hidden="true"></span>'
        + '<span class="wfl-info-txt"><b>' + esc(plural(cot, 'cota', 'cotas')) + '</b> de ' + esc(d.m.nome)
        + ' no ' + esc(onde) + ': ' + esc(fmtCompacto(num(d.m.valor)))
        + (pct ? ', ' + esc(fmtInt(pct)) + '% das cotas do bloco' : '') + '.</span>'
        + (fixada ? '<button type="button" class="wfl-info-fechar" aria-label="Fechar a leitura">&times;</button>' : '');
    }

    function marcarAtivo(run) {
      const ativos = caixa.querySelectorAll('.wfl-run.wfl-ativa');
      for (let i = 0; i < ativos.length; i++) ativos[i].classList.remove('wfl-ativa');
      if (run) run.classList.add('wfl-ativa');
    }

    function mostrar(run, fixada) {
      const html = conteudoInfo(run.getAttribute('data-grupo'), run.getAttribute('data-mod'), fixada);
      if (!html) return;
      vivo = run;
      info.innerHTML = html;
      info.classList.toggle('wfl-fixa', !!fixada);
      info.hidden = false;
      if (dica) dica.hidden = true;
      marcarAtivo(run);
      const btn = info.querySelector('.wfl-info-fechar');
      if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }

    /** Sem leitura fixa, o mouse ou o foco saindo devolvem a dica. */
    function repousar() {
      if (fixa) return;
      vivo = null;
      info.hidden = true;
      info.classList.remove('wfl-fixa');
      if (dica) dica.hidden = false;
      marcarAtivo(null);
    }

    function fechar() {
      fixa = null;
      vivo = null;
      info.hidden = true;
      info.classList.remove('wfl-fixa');
      if (dica) dica.hidden = false;
      marcarAtivo(null);
    }

    function alternar(run) {
      const gch = run.getAttribute('data-grupo'), mch = run.getAttribute('data-mod');
      if (fixa && fixa.grupo === gch && fixa.mod === mch) { fechar(); return; }
      fixa = { grupo: gch, mod: mch };
      mostrar(run, true);
    }

    function acharRun(gch, mch) {
      const runs = caixa.querySelectorAll('.wfl-run');
      for (let i = 0; i < runs.length; i++) {
        if (runs[i].getAttribute('data-grupo') === gch && runs[i].getAttribute('data-mod') === mch) return runs[i];
      }
      return null;
    }

    /* ---------- O realce pela legenda ---------- */

    function aplicarRealce() {
      caixa.classList.toggle('wfl-com-realce', !!realce);
      const runs = caixa.querySelectorAll('.wfl-run');
      for (let i = 0; i < runs.length; i++) {
        runs[i].classList.toggle('wfl-fora', !!realce && runs[i].getAttribute('data-mod') !== realce);
      }
    }

    raiz.querySelectorAll('.wfl-leg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mod = btn.getAttribute('data-mod');
        realce = (realce === mod) ? null : mod;
        raiz.querySelectorAll('.wfl-leg-btn').forEach(function (b) {
          b.setAttribute('aria-pressed', realce && b.getAttribute('data-mod') === realce ? 'true' : 'false');
        });
        aplicarRealce();
      });
    });

    /* ---------- Eventos delegados no contêiner (nunca um por quadradinho) ---------- */

    function runDe(alvo) {
      return (alvo && alvo.closest) ? alvo.closest('.wfl-run') : null;
    }
    caixa.addEventListener('mouseover', function (e) {
      const run = runDe(e.target);
      if (run && !fixa && run !== vivo) mostrar(run, false);
    });
    caixa.addEventListener('mouseout', function (e) {
      const run = runDe(e.target);
      if (run && !fixa && !(e.relatedTarget && run.contains(e.relatedTarget))) repousar();
    });
    caixa.addEventListener('focusin', function (e) {
      const run = runDe(e.target);
      if (run && !fixa && run !== vivo) mostrar(run, false);
    });
    caixa.addEventListener('focusout', function () {
      if (!fixa) repousar();
    });
    caixa.addEventListener('click', function (e) {
      const run = runDe(e.target);
      if (run) { e.stopPropagation(); alternar(run); }
    });
    // Um <g> de SVG não é botão de verdade: Enter e espaço chamam o clique.
    caixa.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const run = runDe(e.target);
      if (run) { e.preventDefault(); alternar(run); }
    });
    document.addEventListener('click', function (e) {
      if (fixa && !caixa.contains(e.target) && !info.contains(e.target)) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !info.hidden) fechar();
    });

    /* ---------- Primeiro desenho e redesenho por largura (padrão da casa) ---------- */

    redesenhar();
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () { redesenhar(); }).observe(caixa);
    } else {
      window.addEventListener('resize', redesenhar);
    }
  };
})();
