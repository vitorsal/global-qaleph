/* abertura-bolsas.js: o painel "Para onde vão as bolsas?" da abertura
   pública da rede, em pequenos múltiplos: um quadro por recorte, todos à
   vista ao mesmo tempo. Toda a Rede primeiro, com selo de total e em linha
   própria; depois o Comitê Gestor e os temas, sob um divisor que diz que os
   recortes somam o total. Cada quadro traz as barras horizontais de cotas
   por modalidade, na MESMA escala e na MESMA ordem de linhas (a ausência
   vira "sem cotas", no mesmo lugar). A cor é fixa por CHAVE de modalidade
   (tokens --bolsa-* em /assets/css/abertura-bolsas.css), nunca por índice;
   a legenda única do cabeçalho destaca uma modalidade em todos os quadros
   sem esconder nada, e a tabela de cotas fica num <details>. O destaque
   abre com o total de cotas no número grande, como nos demais painéis.

   Escolhido pelo gestor em 20/10/2026 entre seis propostas (a "multiplos";
   as outras ficam em automacao/previa-painel/propostas/, como registro, e
   na prévia ?bolsas=chave as aplica por cima). Até então o painel era as
   barras por modalidade com filtro de recorte, desenhadas pelo próprio
   abertura.js (painelBolsas/desenharBolsas, no histórico do git).

   Tudo vem de publico/resumo (r.analises.bolsas); nada é lido de coleção
   nem fixado no código. Registra window.CGT_ABERTURA_BOLSAS, uma função
   (r, api, raiz) que montarBolsas, em abertura.js, chama com a
   CGT_ABERTURA_API na raiz #analises-base. */
(function () {
  'use strict';
  /** Nome curto por chave de modalidade, só para o rótulo das barras (os
      quadros são estreitos); a legenda, os títulos e a tabela levam o nome
      completo que vem do dado. Chave nova cai no nome completo. */
  const CURTO = {
    doutorado_sanduiche: 'Sanduíche',
    prof_visitante_brasil: 'Visitante Brasil',
    prof_visitante_senior: 'Visitante sênior',
    // Capacitação e pós-doutorado já são curtos: ficam com o nome do dado.
  };

  /** "cinco recortes": a quantidade por extenso até dez (masculino). */
  const EXTENSO = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos) {
    const q = Number(n) || 0;
    return (q >= 0 && q <= 10 ? EXTENSO[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }

  /** A chave da modalidade vira token de cor (--bolsa-<chave>): só o que é
      seguro dentro de um atributo style. */
  function chaveCss(ch) { return String(ch || '').replace(/[^a-zA-Z0-9_-]/g, ''); }

  window.CGT_ABERTURA_BOLSAS = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtInt = api.fmtInt, plural = api.plural;
    const fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;
    raiz.classList.add('ab-bolsas');

    const a = (r && r.analises) || {};
    const b = a.bolsas || {};
    const grupos = b.grupos || [];
    // O período como painelBolsas monta: os anos das próprias cotas e, na
    // falta deles, os exercícios do orçamento.
    const anosB = (b.anos && b.anos.length) ? b.anos : ((r && r.anos) || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';
    const fonte = 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.';
    const icone = '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>';

    if (!grupos.length) {
      raiz.innerHTML = api.painel({
        id: 'painel-bolsas', tag: 'Bolsas', icone: icone,
        titulo: 'Para onde vão as bolsas?',
        medida: 'Cotas de bolsa aprovadas por modalidade.',
        corpo: '<p class="ab-nota">Sem cotas de bolsa na proposta.</p>',
        destaque: null, fonte: fonte,
      });
      return;
    }

    // Toda a Rede é o TOTAL; os demais recortes o particionam. Nunca se soma
    // o total com os recortes: ele fica em quadro próprio, apartado.
    const rede = grupos.find(function (g) { return g && g.chave === 'rede'; }) || grupos[0];
    const recortes = grupos.filter(function (g) { return g && g !== rede; });

    /** "Tema 1" para tema-N; os demais ficam com o nome que vem do dado. */
    function curtoGrupo(g) {
      return g.chave && g.chave.indexOf('tema-') === 0 ? 'Tema ' + g.chave.slice(5) : g.nome;
    }
    /** "o Tema 2, Saúde Única," ou "o Comitê Gestor", para as frases. */
    function rotuloGrupo(g, maiuscula) {
      const curto = curtoGrupo(g);
      const art = maiuscula ? 'O ' : 'o ';
      return curto === g.nome ? art + g.nome : art + curto + ', ' + g.nome + ',';
    }

    // A ordem canônica das modalidades: a de Toda a Rede e, depois, o que só
    // aparecer nos recortes. Todos os quadros mostram as MESMAS linhas na
    // MESMA posição, para a comparação ser por lugar, não só por cor.
    const modais = [];
    const vista = {};
    [rede].concat(recortes).forEach(function (g) {
      (g.modalidades || []).forEach(function (m) {
        if (!m || vista[m.chave]) return;
        vista[m.chave] = true;
        modais.push({ chave: m.chave, nome: m.nome });
      });
    });

    // A escala COMUM a todos os quadros: o máximo de cotas entre todas as
    // barras (anti-pattern clássico dos pequenos múltiplos: escala por quadro).
    let maxCotas = 1;
    grupos.forEach(function (g) {
      (g.modalidades || []).forEach(function (m) { maxCotas = Math.max(maxCotas, num(m.cotas)); });
    });

    function corDe(chave) {
      const k = chaveCss(chave);
      return k ? 'var(--bolsa-' + k + ', var(--uc-primary))' : 'var(--uc-primary)';
    }
    function swatch(chave) {
      return '<span class="abm-swatch" style="background:' + corDe(chave) + '" aria-hidden="true"></span>';
    }

    /** Uma linha de barra do quadro. Sem a modalidade no recorte, a linha
        fica no mesmo lugar, apagada: a ausência também se compara. */
    function linha(g, slot) {
      const m = (g.modalidades || []).find(function (x) { return x && x.chave === slot.chave; }) || null;
      const curto = CURTO[slot.chave] || slot.nome;
      const dm = ' data-modal="' + esc(chaveCss(slot.chave)) + '"';
      if (!m) {
        return '<li class="abm-linha abm-vazia"' + dm + ' title="' + esc(slot.nome + ': sem cotas neste quadro.') + '">'
          + '<div class="abm-linha-topo"><span class="abm-rotulo">' + esc(curto) + '</span>'
          + '<span class="abm-valor">sem cotas</span></div>'
          + '<div class="abm-trilho"></div></li>';
      }
      const pct = Math.max(0, Math.min(100, num(m.cotas) / maxCotas * 100));
      return '<li class="abm-linha"' + dm + ' title="' + esc(m.nome + ': ' + plural(m.cotas, 'cota', 'cotas') + ', ' + fmtMoeda(m.valor)) + '">'
        + '<div class="abm-linha-topo"><span class="abm-rotulo">' + esc(curto) + '</span>'
        + '<span class="abm-valor">' + esc(fmtInt(m.cotas)) + '</span></div>'
        + '<div class="abm-trilho"><div class="abm-fill" style="width:' + pct.toFixed(1) + '%;background:' + corDe(slot.chave) + '"></div></div></li>';
    }

    function quadro(g, ehTotal) {
      const destinos = (g.destinos || []).map(function (d) {
        const n = String(d.nome || '');
        return fmtInt(d.cotas) + ' ' + n.charAt(0).toLowerCase() + n.slice(1);
      }).join(' · ');
      const rotA11y = (ehTotal ? g.nome + ', o total da proposta' : curtoGrupo(g) + (curtoGrupo(g) === g.nome ? '' : ', ' + g.nome))
        + ': ' + plural(g.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(g.valor) + '.';
      return '<section class="abm-quadro' + (ehTotal ? ' abm-quadro-total' : '') + '" aria-label="' + esc(rotA11y) + '">'
        + '<header class="abm-q-cab">'
        + (ehTotal ? '<span class="abm-selo">Total</span>' : '')
        + '<h4 class="abm-q-titulo" title="' + esc(g.nome) + '">' + esc(curtoGrupo(g)) + '</h4>'
        + '<p class="abm-q-meta">' + esc(plural(g.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(g.valor)) + '</p>'
        + '</header>'
        + '<ul class="abm-barras">' + modais.map(function (s) { return linha(g, s); }).join('') + '</ul>'
        + (destinos ? '<p class="abm-destino">Destino: ' + esc(destinos) + '.</p>' : '')
        + '</section>';
    }

    /* A legenda única do cabeçalho: cor + nome completo. O botão DESTACA a
       modalidade em todos os quadros ao mesmo tempo; nada é escondido nem
       reescalado (não é um filtro). */
    const legenda = '<ul class="abm-legenda" aria-label="Modalidades de bolsa">' + modais.map(function (s) {
      return '<li><button type="button" class="abm-leg-btn" data-modal="' + esc(chaveCss(s.chave)) + '" aria-pressed="false">'
        + swatch(s.chave) + esc(s.nome) + '</button></li>';
    }).join('') + '</ul>';

    /* A leitura comparativa, montada do dado: a modalidade líder da Rede e
       quem a concentra; e quem lidera em capacitação, quando ela existe. */
    const ordenadas = (rede.modalidades || []).slice().sort(function (x, y) { return num(y.cotas) - num(x.cotas); });
    const topo = ordenadas[0] || null;
    const parte = (topo && num(rede.cotas)) ? Math.round(10 * num(topo.cotas) / num(rede.cotas)) : 0;
    function liderEm(chave) {
      let melhor = null;
      recortes.forEach(function (g) {
        const m = (g.modalidades || []).find(function (x) { return x && x.chave === chave; });
        if (m && (!melhor || num(m.cotas) > num(melhor.cotas))) melhor = { grupo: g, cotas: num(m.cotas) };
      });
      return melhor;
    }
    const liderTopo = topo ? liderEm(topo.chave) : null;
    const modalCap = modais.find(function (s) { return s.chave === 'capacitacao'; }) || null;
    const liderCap = (modalCap && topo && topo.chave !== 'capacitacao') ? liderEm('capacitacao') : null;
    // O destaque abre com o total no número grande, como nos demais
    // desenhos do painel (pedido de 20/10/2026); a leitura comparativa
    // fica no texto, logo abaixo.
    const destaqueHtml = api.destaque({
      icone: 'fi-rr-graduation-cap', numero: fmtInt(rede.cotas), unidade: ' cotas',
      texto: fmtCompacto(rede.valor) + ' em ' + rede.nome + periodo + '.'
        + (topo && parte ? ' ' + fmtInt(parte) + ' em cada 10 cotas são de ' + topo.nome.toLowerCase() + ': '
          + fmtInt(topo.cotas) + ' de ' + fmtInt(rede.cotas) + ', ' + fmtCompacto(topo.valor) + '.' : '')
        + (liderTopo ? ' ' + rotuloGrupo(liderTopo.grupo, true) + ' é o recorte que mais concentra a modalidade: '
          + plural(liderTopo.cotas, 'cota', 'cotas') + '.' : '')
        + (liderCap ? ' Em ' + modalCap.nome.toLowerCase() + ', lidera ' + rotuloGrupo(liderCap.grupo, false)
          + ' com ' + plural(liderCap.cotas, 'cota', 'cotas') + '.' : ''),
    });

    /* O divisor entre o total e os recortes que o repartem. */
    const somaTxt = recortes.length === 1
      ? 'um recorte que, sozinho, dá'
      : extenso(recortes.length, 'recorte', 'recortes') + ' que, somados, dão';
    const divisor = recortes.length
      ? '<p class="abm-divisor"><span>' + esc('Como o total se reparte: ' + somaTxt + ' as '
        + plural(rede.cotas, 'cota', 'cotas') + ' de ' + rede.nome + '.') + '</span></p>'
      : '';

    /* A tabela por extenso, num <details>: o par WCAG do gráfico, com tudo o
       que os títulos das barras contam no passar do mouse. */
    const colunas = [rede].concat(recortes);
    function tdTotal(g) { return g === rede ? ' class="abm-col-total"' : ''; }
    const thead = '<tr><th scope="col" class="abm-th-esq">Modalidade</th>' + colunas.map(function (g) {
      return '<th scope="col"' + (g === rede ? ' class="abm-col-total"' : '') + ' title="' + esc(g.nome) + '">' + esc(curtoGrupo(g)) + '</th>';
    }).join('') + '</tr>';
    const linhasTab = modais.map(function (s) {
      return '<tr><th scope="row" class="abm-th-esq">' + swatch(s.chave) + esc(s.nome) + '</th>'
        + colunas.map(function (g) {
          const m = (g.modalidades || []).find(function (x) { return x && x.chave === s.chave; });
          const titulo = g.nome + ', ' + s.nome
            + (m ? ': ' + plural(m.cotas, 'cota', 'cotas') + ', ' + fmtMoeda(m.valor) : ': sem cotas');
          return '<td' + tdTotal(g) + ' title="' + esc(titulo) + '">' + (m ? esc(fmtInt(m.cotas)) : '0') + '</td>';
        }).join('') + '</tr>';
    }).join('');
    const rodapeTab = '<tr class="abm-tr-total"><th scope="row" class="abm-th-esq">Total de cotas</th>'
      + colunas.map(function (g) { return '<td' + tdTotal(g) + '>' + esc(fmtInt(g.cotas)) + '</td>'; }).join('') + '</tr>'
      + '<tr class="abm-tr-total"><th scope="row" class="abm-th-esq">Valor</th>'
      + colunas.map(function (g) {
        return '<td' + tdTotal(g) + ' title="' + esc(fmtMoeda(g.valor)) + '">' + esc(fmtCompacto(g.valor)) + '</td>';
      }).join('') + '</tr>';
    const tabela = '<details class="abm-detalhes"><summary>Ver a tabela de cotas por modalidade e recorte</summary>'
      + '<div class="abm-rolagem" tabindex="0" role="region" aria-label="Tabela de cotas por modalidade e recorte, com rolagem horizontal">'
      + '<table class="abm-tabela">'
      + '<caption class="abm-sr">' + esc('Cotas de bolsa por modalidade e recorte; as duas últimas linhas trazem o total de cotas e o valor de cada recorte. ' + rede.nome + ' é o total: os demais recortes, juntos, perfazem exatamente ele.') + '</caption>'
      + '<thead>' + thead + '</thead><tbody>' + linhasTab + rodapeTab + '</tbody></table></div>'
      + '<p class="abm-nota-tab">' + esc('Cotas por recorte; valores em reais, compactos. ' + rede.nome + ' é o total: os demais recortes, juntos, perfazem exatamente ele.') + '</p>'
      + '</details>';

    const grade = '<div class="abm-grade">'
      + quadro(rede, true)
      + '<div class="abm-leitura">' + destaqueHtml + '</div>'
      + divisor
      + recortes.map(function (g) { return quadro(g, false); }).join('')
      + '</div>';

    raiz.innerHTML = api.painel({
      id: 'painel-bolsas', tag: 'Bolsas', icone: icone,
      titulo: 'Para onde vão as bolsas?',
      medida: 'Um quadro por recorte, com as cotas por modalidade, tudo na mesma escala: barras do mesmo comprimento valem o mesmo número de cotas em qualquer quadro. Na legenda, um clique destaca uma modalidade em todos os quadros.',
      filtroHtml: legenda,
      corpo: grade + tabela,
      destaque: null,
      fonte: fonte,
    });

    /* A legenda destaca uma modalidade em todos os quadros; o mesmo botão, ou
       Esc, desfaz. Só opacidade: nada some, nada muda de escala. */
    function aplicar(chave) {
      raiz.querySelectorAll('.abm-leg-btn').forEach(function (bt) {
        bt.setAttribute('aria-pressed', chave && bt.getAttribute('data-modal') === chave ? 'true' : 'false');
      });
      raiz.querySelectorAll('.abm-linha').forEach(function (li) {
        li.classList.toggle('abm-apagada', !!chave && li.getAttribute('data-modal') !== chave);
      });
    }
    raiz.querySelectorAll('.abm-leg-btn').forEach(function (bt) {
      bt.addEventListener('click', function () {
        const ativa = bt.getAttribute('aria-pressed') === 'true';
        aplicar(ativa ? null : bt.getAttribute('data-modal'));
      });
    });
    raiz.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') aplicar(null);
    });
  };
})();
