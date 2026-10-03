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

   O mapa usa `/redes/assets/mapa-brasil.js` (projeção, traçado e centro de
   cada estado), que a abertura pública também usa. Aqui ficam só as classes,
   os rótulos e as cores do painel.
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
   * 2. Mapa — onde estão as instituições
   * ============================================================ */

  async function renderMapa(estado) {
    const alvo = el('pn-vis-mapa');
    if (!alvo) return;
    const insts = instituicoes(estado);
    const secao = el('pn-vis-mapa-secao');
    if (!insts.length) { if (secao) secao.hidden = true; return; }
    if (secao) secao.hidden = false;

    if (!window.CGT_MAPA_BRASIL) { if (secao) secao.hidden = true; return; }

    // As MESMAS medidas da abertura pública (abertura.js) e da página de
    // divulgação de onde ela veio: 700 x 580, Mercator em [-52, -15], escala
    // 750. O painel e a abertura mostram o mesmo mapa, não dois parecidos.
    const L = 700, A = 580;
    let mapa;
    try {
      mapa = await window.CGT_MAPA_BRASIL.preparar({ largura: L, altura: A, centro: [-52, -15], escala: 750 });
    } catch (e) {
      // Mapa é ilustração: sem ele o painel continua inteiro. O aviso fica no
      // console, e a seção some em vez de mostrar uma moldura vazia.
      console.warn('[CGT] mapa do Brasil não carregou:', e.message);
      if (secao) secao.hidden = true;
      return;
    }

    const escuroAgora = escuro();
    const porUf = {};
    insts.forEach(function (i) { (porUf[i.uf] = porUf[i.uf] || []).push(i); });

    // Onde cai cada UF, em pixel.
    const centroUf = {};
    mapa.estados.forEach(function (e) { if (e.uf && e.centro) centroUf[e.uf] = e.centro; });

    const maxPpg = Math.max.apply(null, insts.map(i => i.ppgs).concat([1]));

    // Estados: pintados quando têm instituição da Rede.
    const estados = mapa.estados.map(function (e) {
      const minhas = e.uf ? porUf[e.uf] : null;
      const cor = minhas && minhas.length ? minhas[0].cor : null;
      // Tinta leve (12% no claro, 21% no escuro), como a divulgação pinta: o
      // estado é fundo, a marca é que é a instituição. Mais tinta que isto
      // "estoura" o mapa, nas palavras de quem o viu.
      const preenche = cor ? cor + (escuroAgora ? '35' : '20')
        : (escuroAgora ? '#2D2D2D' : '#e0e0de');
      const traco = cor ? (escuroAgora ? cor + '80' : cor) : (escuroAgora ? '#444' : '#ffffff');
      return '<path d="' + e.d + '" fill="' + preenche
        + '" stroke="' + traco + '" stroke-width="' + (cor ? 1.5 : 0.5) + '"></path>';
    }).join('');

    // Linhas ligando as instituições: a Rede é a malha, não os pontos.
    const pontos = insts.map(function (i) {
      const base = centroUf[i.uf];
      if (!base) return null;
      // Duas instituições no mesmo estado não podem cair no mesmo pixel.
      const irmas = porUf[i.uf] || [];
      const k = irmas.indexOf(i);
      const ang = (k / Math.max(1, irmas.length)) * Math.PI * 2;
      const raio = irmas.length > 1 ? 30 : 0;
      return Object.assign({}, i, {
        x: base[0] + Math.cos(ang) * raio,
        y: base[1] + Math.sin(ang) * raio,
      });
    }).filter(Boolean);

    let malha = '';
    for (let i = 0; i < pontos.length; i++) {
      for (let j = i + 1; j < pontos.length; j++) {
        malha += '<line x1="' + pontos[i].x.toFixed(1) + '" y1="' + pontos[i].y.toFixed(1)
          + '" x2="' + pontos[j].x.toFixed(1) + '" y2="' + pontos[j].y.toFixed(1)
          + '" stroke="' + (escuroAgora ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.25)')
          + '" stroke-width="0.5" stroke-dasharray="4 6"></line>';
      }
    }

    /**
     * O rótulo de cada marca, desviando dos que já foram postos.
     *
     * Sem isto os rótulos se montam: UFG e IF Goiano caem as duas em Goiás, e
     * UFRRJ e UNIFESP a um palmo uma da outra no Sudeste — e o texto de uma
     * passa por cima da bolinha e do texto da outra. Não é enfeite: rótulo
     * sobreposto é rótulo ilegível, e o mapa deixa de dizer quem é quem.
     *
     * A conta é a mais simples que resolve: oito posições tentadas em ordem
     * (direita, esquerda, e as duas com desvio para cima e para baixo), e
     * fica a primeira que não encosta em caixa já ocupada nem em marca. A
     * largura do texto é estimada pela contagem de caracteres — medir de
     * verdade exigiria estar no DOM, e o erro de uma estimativa generosa é
     * afastar um rótulo que caberia, não sobrepor um que não cabe.
     */
    const caixas = pontos.map(function (p) {
      const r = 6 + (p.ppgs / maxPpg) * 18;
      return { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 };
    });

    function encosta(a) {
      return caixas.some(function (b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      });
    }

    const marcas = pontos.map(function (p) {
      const r = 6 + (p.ppgs / maxPpg) * 18;
      const detalhe = p.ppgs + ' PPG' + (p.ppgs === 1 ? '' : 's')
        + (p.municipio ? ' · ' + p.municipio + (p.uf ? ', ' + p.uf : '') : (p.uf ? ' · ' + p.uf : ''));
      // 7px por caractere a 13px de corpo, 5,6px a 11px: estimativa larga.
      const larg = Math.max(p.sigla.length * 7.2, detalhe.length * 5.7);
      const alt = 28;
      const vao = r + 10;

      const candidatos = [];
      [-5, -30, 25, -55, 50].forEach(function (dy) {
        candidatos.push({ anc: 'start', dx: vao, dy: dy });
        candidatos.push({ anc: 'end', dx: -vao, dy: dy });
      });

      let posto = candidatos[0];
      for (let i = 0; i < candidatos.length; i++) {
        const c = candidatos[i];
        const x0 = c.anc === 'end' ? p.x + c.dx - larg : p.x + c.dx;
        const caixa = { x: x0, y: p.y + c.dy - 14, w: larg, h: alt };
        // Fora da moldura não adianta ser livre: o texto sairia do SVG.
        if (caixa.x < 2 || caixa.x + caixa.w > L - 2) continue;
        if (!encosta(caixa)) { posto = c; caixas.push(caixa); break; }
        if (i === candidatos.length - 1) caixas.push(caixa);
      }

      const tx = (p.x + posto.dx).toFixed(1);
      return '<g>'
        + '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (r + 8).toFixed(1)
        + '" fill="' + p.cor + '" opacity="0.15"></circle>'
        + '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r.toFixed(1)
        + '" fill="' + p.cor + '" stroke="#ffffff" stroke-width="2"></circle>'
        + '<text class="pn-mapa-sigla" x="' + tx + '" y="' + (p.y + posto.dy - 2).toFixed(1)
        + '" text-anchor="' + posto.anc + '">' + esc(p.sigla) + '</text>'
        + '<text class="pn-mapa-det" x="' + tx + '" y="' + (p.y + posto.dy + 13).toFixed(1)
        + '" text-anchor="' + posto.anc + '">' + esc(detalhe) + '</text>'
        + '</g>';
    }).join('');

    // As instituições sem UF cadastrada não têm onde pousar: dizer isso é
    // melhor do que deixá-las fora do mapa em silêncio.
    const semUf = insts.filter(i => !i.uf || !centroUf[i.uf]).map(i => i.sigla);

    const descricao = 'Mapa do Brasil com ' + pontos.length + ' instituições da Rede: '
      + pontos.map(p => p.sigla + ', ' + p.ppgs + ' PPGs'
        + (p.municipio ? ', ' + p.municipio : '')).join('; ') + '.';

    alvo.innerHTML =
      '<svg class="pn-mapa-svg" viewBox="0 0 ' + L + ' ' + A + '" role="img"'
      + ' aria-label="' + esc(descricao) + '" preserveAspectRatio="xMidYMid meet">'
      + estados + malha + marcas
      + '</svg>'
      + (semUf.length
        ? '<p class="pn-mapa-aviso">Sem estado cadastrado, fora do mapa: '
          + esc(semUf.join(', ')) + '. Informe a UF no Diagnóstico.</p>'
        : '');

    renderNotas(insts);
    renderLegenda(insts);
  }

  /** Quantos PPGs a Rede tem em cada nota. */
  function renderNotas(insts) {
    const alvo = el('pn-vis-notas');
    if (!alvo) return;
    const conta = {};
    let semNota = 0;
    insts.forEach(function (i) {
      i.notas.forEach(function (n) {
        const k = (n === null || n === undefined || n === '') ? null : String(n);
        if (k) conta[k] = (conta[k] || 0) + 1;
        else semNota++;
      });
    });
    // PPG sem nota nem conceito tem linha própria. Omiti-lo faria a soma das
    // notas não bater com o total de PPGs da legenda ao lado, e quem reparasse
    // na diferença não teria como saber de onde ela vem.
    if (semNota) conta['—'] = semNota;
    const chaves = Object.keys(conta).sort(function (a, b) {
      const na = Number(a), nb = Number(b);
      // 'A' é conceito, não número: fica no topo, acima do 7.
      if (!Number.isFinite(na)) return -1;
      if (!Number.isFinite(nb)) return 1;
      return nb - na;
    });
    if (!chaves.length) { alvo.innerHTML = ''; return; }
    const max = Math.max.apply(null, chaves.map(k => conta[k]));
    const total = chaves.reduce((s, k) => s + conta[k], 0);
    alvo.innerHTML = '<div class="pn-notas-tit">Notas CAPES · ' + total + ' PPGs</div>'
      + chaves.map(function (k) {
        return '<div class="pn-nota-linha">'
          + '<span class="pn-nota-sel">' + esc(k) + '</span>'
          + '<span class="pn-nota-track"><span class="pn-nota-fill" style="width:'
          + clampPct((conta[k] / max) * 100) + '%"></span></span>'
          + '<span class="pn-nota-qtd">' + conta[k] + '</span>'
          + '</div>';
      }).join('');
  }

  function renderLegenda(insts) {
    const alvo = el('pn-vis-legenda');
    if (!alvo) return;
    // Quem coordena aparece aqui, e não no mapa: no mapa "(coordenadora)"
    // triplicava o comprimento do rótulo e era ele que empurrava os vizinhos.
    alvo.innerHTML = insts.map(function (i) {
      return '<span class="pn-leg-item"><i class="pn-leg-bola" style="background:'
        + i.cor + '"></i>' + esc(i.sigla) + ' (' + i.ppgs + ')'
        + (i.papel === 'coordenadora' ? ' <small>coord.</small>' : '') + '</span>';
    }).join('');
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
    // O mapa é assíncrono e não pode segurar os outros três.
    renderMapa(estado).catch(function (e) { console.warn('[CGT] mapa:', e); });
  }

  window.CGT_PAINEL_VISUAIS = { render };
})();
