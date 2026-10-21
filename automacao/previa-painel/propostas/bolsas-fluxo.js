/* ======================================================================
   bolsas-fluxo.js: proposta "fluxo", O caminho das bolsas, para o painel
   "Para onde vão as bolsas?" da abertura pública da Rede GAIA (prévia
   local, 20/10/2026).

   O que desenha: um diagrama de fluxo (Sankey de duas colunas, SVG a
   mão, curvas de Bézier horizontais): à esquerda as cinco instâncias que
   receberam cotas (Comitê Gestor e Temas 1 a 4, alturas proporcionais às
   cotas; juntas somam a Rede), à direita as cinco modalidades de bolsa.
   Cada fita liga instância a modalidade com espessura igual às cotas
   daquele par; a cor é SEMPRE a da modalidade, pelo mapa fixo em
   bolsas-fluxo.css (pela chave, nunca pelo índice: a mesma modalidade
   tem a mesma cor em qualquer lugar). O destino (exterior ou Brasil)
   existe no dado só por instância, sem cruzamento com modalidade, então
   vira um bloco separado de pares de barras ao lado do destaque, nunca
   uma terceira coluna encadeada. Passar o mouse, tocar ou focar numa
   fita ou num nó realça os caminhos ligados e mostra a caixa de detalhe
   (instância, modalidade, cotas, valor e participações); clique, Enter
   ou espaço fixam a caixa, Esc ou clique fora fecham. Abaixo de 760px as
   colunas viram duas listas empilhadas, as fitas somem e entra a lista
   das 5 maiores ligações com o botão de ver todas.

   Tudo vem de `publico/resumo` (r.analises.bolsas) em tempo de execução;
   nada é lido de coleção nem fixado no código. SVG sem biblioteca, sem
   fetch; todo texto vindo do dado passa por api.esc. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas.fluxo; entra por
   ?bolsas=fluxo na prévia. Em produção nada disto é carregado.
   ====================================================================== */
(function () {
  'use strict';

  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas = window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas || {};

  const ICONE = '<i class="fi fi-rr-graduation-cap" aria-hidden="true"></i>';

  /* Nome curto por modalidade, para o rótulo direto caber ao lado do nó;
     o nome completo segue no title, no aria-label e na caixa de detalhe.
     Modalidade fora deste mapa usa o próprio nome vindo do dado. */
  const CURTO_MOD = {
    prof_visitante_brasil: 'Visitante no Brasil',
    prof_visitante_senior: 'Visitante sênior',
    // As demais já são curtas: ficam com o nome que vem do dado.
  };

  /* A geometria do SVG, em unidades do viewBox (nada disto é dado). */
  const W = 880;            // largura do viewBox
  const NW = 14;            // largura do retângulo de cada nó
  const LX = 184;           // x do nó da esquerda (o rótulo fica antes dele)
  const RX = 682;           // x do nó da direita (o rótulo fica depois dele)
  const TOPO = 34;          // y do primeiro nó; acima ficam as legendas das colunas
  const VAO = 16;           // vão vertical entre nós da mesma coluna (sem traço de contorno)
  const ALTURA_UTIL = 376;  // soma alvo das alturas dos nós de uma coluna
  const FITA_MIN = 2;       // espessura mínima de fita: o pós-doutorado tem 1 cota
  const NO_MIN = 6;         // altura mínima de nó, para haver alvo e foco visíveis
  const N_MAIORES = 5;      // quantas ligações a lista do celular mostra de saída

  window.CGT_ABERTURA_VARIANTES_EXTRA.bolsas['fluxo'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtInt = api.fmtInt, plural = api.plural;
    const fmtCompacto = api.fmtCompacto, fmtMoeda = api.fmtMoeda;

    raiz.classList.add('ab-bolsas-fluxo');

    /* ---------- Utilidades ---------- */
    function f(n) { return String(Math.round(n * 100) / 100); }
    function pcti(parte, todo) { return num(todo) ? Math.round(100 * num(parte) / num(todo)) : 0; }
    function minusculo(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
    function rotuloGrupo(g) { return String(g.chave).indexOf('tema-') === 0 ? 'Tema ' + String(g.chave).slice(5) : g.nome; }
    function curtoMod(chave, nome) { return CURTO_MOD[chave] || nome; }
    /* A cor de uma modalidade: sempre pela CHAVE, via custom property do
       css (os temas claro e escuro redefinem o token lá); nunca pelo
       índice. O cinza de reserva cobre modalidade futura fora do mapa. */
    function corMod(chave) { return 'var(--bolsa-' + String(chave).replace(/[^a-z0-9_-]/gi, '') + ', #999999)'; }
    function swatch(cor) { return '<span class="ab-fx-swatch" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }

    /* ---------- O dado ---------- */
    const analises = (r && r.analises) || {};
    const dadosBolsas = analises.bolsas || {};
    const grupos = (dadosBolsas.grupos || []).filter(function (g) { return g && g.chave; });
    const rede = grupos.find(function (g) { return g.chave === 'rede'; }) || null;
    /* A Rede é o TOTAL (Comitê + temas): nunca entra na coluna, só confere. */
    const partes = grupos.filter(function (g) { return g.chave !== 'rede'; });

    const anosB = (dadosBolsas.anos && dadosBolsas.anos.length) ? dadosBolsas.anos : (r.anos || []);
    const periodo = anosB.length ? ', ' + anosB[0] + ' a ' + anosB[anosB.length - 1] : '';
    const fonte = 'Cotas de bolsa da proposta aprovada, por instância de alocação (tema ou Comitê Gestor)' + periodo + '.';

    if (!partes.length) {
      raiz.innerHTML = api.painel({
        id: 'painel-bolsas', tag: 'Bolsas', icone: ICONE,
        titulo: 'Para onde vão as bolsas?',
        medida: 'Cotas de bolsa aprovadas, da instância para a modalidade.',
        corpo: '<p class="ab-nota">Sem cotas de bolsa na proposta.</p>',
        destaque: null, fonte: fonte,
      });
      return;
    }

    /* A coluna da direita é agregada das próprias partições: assim as
       duas colunas fecham na mesma soma que as fitas desenham, venha o
       que vier no dado. O grupo `rede`, quando existe, dá os totais do
       destaque (e bate com o agregado por construção da proposta). */
    const modPorChave = {};
    const modalidades = [];
    partes.forEach(function (p) {
      (p.modalidades || []).forEach(function (m) {
        let agg = modPorChave[m.chave];
        if (!agg) { agg = modPorChave[m.chave] = { chave: m.chave, nome: m.nome, cotas: 0, valor: 0 }; modalidades.push(agg); }
        agg.cotas += num(m.cotas);
        agg.valor += num(m.valor);
      });
    });
    modalidades.sort(function (a, b) { return b.cotas - a.cotas; });
    const idxMod = {}; modalidades.forEach(function (m, i) { idxMod[m.chave] = i; });
    const idxParte = {}; partes.forEach(function (p, i) { idxParte[p.chave] = i; });

    /* Uma fita por par instância x modalidade: só o que o dado traz. */
    const links = [];
    partes.forEach(function (p) {
      (p.modalidades || []).forEach(function (m) {
        links.push({ de: p.chave, para: m.chave, cotas: num(m.cotas), valor: num(m.valor), parte: p, mod: modPorChave[m.chave] });
      });
    });

    const totalCotas = rede ? num(rede.cotas) : partes.reduce(function (s, p) { return s + num(p.cotas); }, 0);
    const totalValor = rede ? num(rede.valor) : partes.reduce(function (s, p) { return s + num(p.valor); }, 0);
    const maior = modalidades[0] || null;
    const decimos = (maior && totalCotas) ? Math.round(10 * maior.cotas / totalCotas) : 0;

    /* As maiores ligações: viram os alvos de teclado no SVG e a lista
       inicial do celular; as demais ficam no botão de ver todas e nas
       caixas de detalhe dos nós (presença garantida das fitas de 1 cota). */
    const ordenadas = links.slice().sort(function (a, b) { return b.cotas - a.cotas; });
    ordenadas.slice(0, N_MAIORES).forEach(function (l) { l.principal = true; });

    /* ---------- A geometria ---------- */
    const escala = ALTURA_UTIL / Math.max(1, totalCotas);
    links.forEach(function (l) { l.t = Math.max(FITA_MIN, l.cotas * escala); });

    /* Empilha os nós de uma coluna e dá a cada fita o seu y de saída
       (sy) ou de chegada (ty). Dentro do nó as fitas seguem a ordem da
       coluna oposta, para cruzarem menos; quando o mínimo de 2px infla a
       soma além da altura ideal, o excedente é centrado no nó. */
    function empilhar(nos, lado) {
      let y = TOPO;
      nos.forEach(function (n) {
        const seus = links.filter(function (l) { return (lado === 'e' ? l.de : l.para) === n.chave; });
        seus.sort(function (a, b) {
          return lado === 'e' ? (idxMod[a.para] - idxMod[b.para]) : (idxParte[a.de] - idxParte[b.de]);
        });
        const soma = seus.reduce(function (s, l) { return s + l.t; }, 0);
        n.h = Math.max(NO_MIN, soma);
        n.y = y;
        let yc = y + (n.h - soma) / 2;
        seus.forEach(function (l) {
          if (lado === 'e') { l.sy = yc; } else { l.ty = yc; }
          yc += l.t;
        });
        y += n.h + VAO;
      });
      return y - VAO;
    }
    const nosEsq = partes.map(function (p) {
      return { chave: p.chave, nome: p.nome, rot: rotuloGrupo(p), cotas: num(p.cotas), valor: num(p.valor) };
    });
    const nosDir = modalidades.map(function (m) {
      return { chave: m.chave, nome: m.nome, rot: curtoMod(m.chave, m.nome), cotas: m.cotas, valor: m.valor };
    });
    const fimEsq = empilhar(nosEsq, 'e');
    const fimDir = empilhar(nosDir, 'd');
    const H = Math.ceil(Math.max(fimEsq, fimDir)) + 14;

    /* ---------- O SVG ---------- */
    function caminhoFita(l) {
      const x0 = LX + NW, x1 = RX, cx = (x0 + x1) / 2;
      return 'M' + f(x0) + ' ' + f(l.sy)
        + ' C' + f(cx) + ' ' + f(l.sy) + ' ' + f(cx) + ' ' + f(l.ty) + ' ' + f(x1) + ' ' + f(l.ty)
        + ' L' + f(x1) + ' ' + f(l.ty + l.t)
        + ' C' + f(cx) + ' ' + f(l.ty + l.t) + ' ' + f(cx) + ' ' + f(l.sy + l.t) + ' ' + f(x0) + ' ' + f(l.sy + l.t)
        + ' Z';
    }
    /* A linha central da fita, engrossada e invisível: o alvo de mouse
       das fitas finas (anti-alvo-de-agulha; a de 1 cota tem 2px). */
    function caminhoCentro(l) {
      const x0 = LX + NW, x1 = RX, cx = (x0 + x1) / 2;
      const y0 = l.sy + l.t / 2, y1 = l.ty + l.t / 2;
      return 'M' + f(x0) + ' ' + f(y0) + ' C' + f(cx) + ' ' + f(y0) + ' ' + f(cx) + ' ' + f(y1) + ' ' + f(x1) + ' ' + f(y1);
    }
    function leituraFita(l) {
      const rot = rotuloGrupo(l.parte);
      return 'Do ' + rot + (rot !== l.parte.nome ? ' (' + l.parte.nome + ')' : '')
        + ' para ' + minusculo(l.mod.nome) + ': ' + plural(l.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(l.valor) + '.';
    }

    const svgFitas = links.map(function (l, i) {
      const cor = corMod(l.para);
      /* Só as maiores entram na ordem do Tab; as demais ficam no mouse e
         nas caixas dos nós (e fora da árvore de acessibilidade, para o
         leitor de tela não ouvir duas vezes o que o nó já conta). */
      const foco = l.principal
        ? ' tabindex="0" role="button" aria-label="' + esc(leituraFita(l)) + '"'
        : ' aria-hidden="true"';
      return '<g class="ab-fx-fita-g" data-fita="' + i + '"' + foco + '>'
        + '<title>' + esc(leituraFita(l)) + '</title>'
        + '<path class="ab-fx-fita" d="' + caminhoFita(l) + '" style="fill:' + esc(cor) + ';stroke:' + esc(cor) + '"></path>'
        + (l.t < 10 ? '<path class="ab-fx-fita-alvo" d="' + caminhoCentro(l) + '" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"></path>' : '')
        + '</g>';
    }).join('');

    const svgNosEsq = nosEsq.map(function (n) {
      const cy = n.y + n.h / 2;
      const leitura = (n.rot !== n.nome ? n.rot + ', ' + n.nome : n.nome) + ': '
        + plural(n.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(n.valor) + ', '
        + pcti(n.cotas, totalCotas) + '% da Rede. Abre o detalhe das ligações.';
      return '<g class="ab-fx-no" data-no="' + esc(n.chave) + '" tabindex="0" role="button" aria-label="' + esc(leitura) + '">'
        + '<title>' + esc((n.rot !== n.nome ? n.nome + '. ' : '') + plural(n.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(n.valor)) + '</title>'
        + '<rect class="ab-fx-alvo" x="0" y="' + f(Math.min(n.y, cy - 16)) + '" width="' + (LX + NW + 4) + '" height="' + f(Math.max(n.h, 32)) + '" fill="transparent"></rect>'
        + '<rect class="ab-fx-ret ab-fx-ret-esq" x="' + LX + '" y="' + f(n.y) + '" width="' + NW + '" height="' + f(n.h) + '" rx="2"></rect>'
        + '<text class="ab-fx-lbl" x="' + (LX - 10) + '" y="' + f(cy - 2.5) + '" text-anchor="end">' + esc(n.rot) + '</text>'
        + '<text class="ab-fx-sub" x="' + (LX - 10) + '" y="' + f(cy + 12) + '" text-anchor="end">' + esc(plural(n.cotas, 'cota', 'cotas')) + '</text>'
        + '</g>';
    }).join('');

    const svgNosDir = nosDir.map(function (n) {
      const cy = n.y + n.h / 2;
      const cor = corMod(n.chave);
      const leitura = n.nome + ': ' + plural(n.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(n.valor) + ', '
        + pcti(n.cotas, totalCotas) + '% das cotas da Rede. Abre o detalhe por instância.';
      /* Nó baixo (5 cotas ou 1 cota) leva rótulo de uma linha só, para os
         rótulos vizinhos não se atropelarem. */
      const texto = n.h >= 26
        ? '<text class="ab-fx-lbl" x="' + (RX + NW + 10) + '" y="' + f(cy - 2.5) + '">' + esc(n.rot) + '</text>'
          + '<text class="ab-fx-sub" x="' + (RX + NW + 10) + '" y="' + f(cy + 12) + '">' + esc(plural(n.cotas, 'cota', 'cotas')) + '</text>'
        : '<text class="ab-fx-um" x="' + (RX + NW + 10) + '" y="' + f(cy + 4) + '"><tspan class="ab-fx-um-nome">' + esc(n.rot) + '</tspan><tspan class="ab-fx-um-sub"> · ' + esc(plural(n.cotas, 'cota', 'cotas')) + '</tspan></text>';
      return '<g class="ab-fx-no" data-no="' + esc(n.chave) + '" tabindex="0" role="button" aria-label="' + esc(leitura) + '">'
        + '<title>' + esc(n.nome + ': ' + plural(n.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(n.valor)) + '</title>'
        + '<rect class="ab-fx-alvo" x="' + (RX - 4) + '" y="' + f(Math.min(n.y, cy - 16)) + '" width="' + (W - RX + 4) + '" height="' + f(Math.max(n.h, 32)) + '" fill="transparent"></rect>'
        + '<rect class="ab-fx-ret" x="' + RX + '" y="' + f(n.y) + '" width="' + NW + '" height="' + f(n.h) + '" rx="2" style="fill:' + esc(cor) + '"></rect>'
        + texto
        + '</g>';
    }).join('');

    const legendasColunas = '<text class="ab-fx-cap" x="' + (LX + NW) + '" y="16" text-anchor="end">De onde: instância</text>'
      + '<text class="ab-fx-cap" x="' + RX + '" y="16">Para onde: modalidade</text>';

    const rotuloSvg = 'Diagrama de fluxo das bolsas: ' + plural(totalCotas, 'cota', 'cotas') + ' saem de '
      + plural(partes.length, 'instância', 'instâncias') + ' para ' + plural(modalidades.length, 'modalidade', 'modalidades')
      + '. Cada caixa e cada fita maior pode ser percorrida com Tab.';
    const svgHtml = '<div class="ab-fx-svgwrap">'
      + '<svg class="ab-fx-svg" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(rotuloSvg) + '">'
      + legendasColunas + svgFitas + svgNosEsq + svgNosDir
      + '</svg></div>';

    /* ---------- O celular: as colunas viram listas, as fitas viram a
       lista das maiores ligações (de onde, para onde) ---------- */
    // O valor em reais entra visível nas três listas: no celular elas são o
    // único caminho até ele (o SVG e a caixa de detalhe ficam de fora).
    const liPartes = partes.map(function (p) {
      return '<li title="' + esc(p.nome) + '"><span class="ab-fx-mnome">' + esc(rotuloGrupo(p)) + '</span><b class="ab-fx-mnum">' + esc(plural(p.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(p.valor)) + '</b></li>';
    }).join('');
    const liMods = modalidades.map(function (m) {
      return '<li>' + swatch(corMod(m.chave)) + '<span class="ab-fx-mnome">' + esc(m.nome) + '</span><b class="ab-fx-mnum">' + esc(plural(m.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(m.valor)) + '</b></li>';
    }).join('');
    const liLigas = ordenadas.map(function (l, i) {
      return '<li' + (i >= N_MAIORES ? ' data-extra hidden' : '') + ' title="' + esc(leituraFita(l)) + '">'
        + swatch(corMod(l.para))
        + '<span class="ab-fx-mnome">' + esc(rotuloGrupo(l.parte)) + ' <span aria-hidden="true">→</span><span class="ab-fx-sr"> para</span> ' + esc(curtoMod(l.para, l.mod.nome)) + '</span>'
        + '<b class="ab-fx-mnum">' + esc(plural(l.cotas, 'cota', 'cotas') + ' · ' + fmtCompacto(l.valor)) + '</b></li>';
    }).join('');
    const btnTodas = ordenadas.length > N_MAIORES
      ? '<button type="button" class="ab-filtro-btn ab-fx-vertodas" aria-expanded="false">Ver todas as ' + fmtInt(ordenadas.length) + ' ligações</button>'
      : '';
    const mobileHtml = '<div class="ab-fx-mobile">'
      + '<p class="ab-grafico-titulo">De onde saem as cotas</p><ul class="ab-fx-mlista">' + liPartes + '</ul>'
      + '<p class="ab-grafico-titulo">Para quais modalidades</p><ul class="ab-fx-mlista">' + liMods + '</ul>'
      + '<p class="ab-grafico-titulo">As maiores ligações</p><ul class="ab-fx-mlista ab-fx-mligas">' + liLigas + '</ul>'
      + btnTodas
      + '</div>';

    /* ---------- O destino, em bloco separado: o dado traz exterior x
       Brasil POR INSTÂNCIA e não cruza destino com modalidade; por isso
       pares de barras por instância, nunca uma terceira coluna. Escala
       única em todas as barras, para os comprimentos serem comparáveis. */
    let maxDest = 1;
    partes.forEach(function (p) {
      (p.destinos || []).forEach(function (d) { maxDest = Math.max(maxDest, num(d.cotas)); });
    });
    const destRede = (rede && rede.destinos && rede.destinos.length) ? rede.destinos : (function () {
      const porChave = {}, lista = [];
      partes.forEach(function (p) {
        (p.destinos || []).forEach(function (d) {
          let agg = porChave[d.chave];
          if (!agg) { agg = porChave[d.chave] = { chave: d.chave, nome: d.nome, cotas: 0 }; lista.push(agg); }
          agg.cotas += num(d.cotas);
        });
      });
      return lista;
    })();
    const resumoDest = destRede.map(function (d) { return fmtInt(d.cotas) + ' ' + minusculo(d.nome); }).join(' e ');
    const gruposDest = partes.map(function (p) {
      const linhas = (p.destinos || []).map(function (d) {
        const w = Math.max(2, 100 * num(d.cotas) / maxDest);
        return '<span class="ab-fx-dest-linha"><span class="ab-fx-dest-rot">' + esc(d.nome) + '</span>'
          + '<span class="ab-fx-dest-trilho"><span class="ab-fx-dest-barra ' + (d.chave === 'brasil' ? 'ab-fx-dest-b' : 'ab-fx-dest-e') + '" style="width:' + f(w) + '%"></span></span>'
          + '<b class="ab-fx-dest-num">' + fmtInt(d.cotas) + '</b></span>';
      }).join('');
      return '<li class="ab-fx-dest-grp" title="' + esc(p.nome) + '"><b class="ab-fx-dest-nome">' + esc(rotuloGrupo(p)) + '</b>' + linhas + '</li>';
    }).join('');
    const destinosHtml = '<div class="ab-fx-dest">'
      + '<p class="ab-grafico-titulo">Destino das bolsas, por instância</p>'
      + '<p class="ab-nota ab-fx-dest-nota">' + (resumoDest ? 'Na Rede toda: ' + esc(resumoDest) + '. ' : '')
      + 'O dado informa o destino por instância e não o cruza com modalidade.</p>'
      + '<ul class="ab-fx-dest-lista">' + gruposDest + '</ul>'
      + '</div>';

    /* ---------- O painel inteiro ---------- */
    const destaqueObj = {
      icone: 'fi-rr-graduation-cap',
      numero: fmtInt(totalCotas),
      unidade: ' cotas',
      texto: fmtCompacto(totalValor) + ' em bolsas para toda a Rede.'
        + (maior && decimos ? ' ' + decimos + ' em cada 10 cotas são de ' + minusculo(maior.nome) + ', a caixa mais alta da direita.' : ''),
    };
    const dica = 'Passe o mouse, toque ou use Tab nas caixas e nas fitas para ver cotas, valor e a parte de cada caminho; Enter fixa o detalhe.';
    /* Sem a classe ab-painel-largo de propósito: o fluxo precisa da
       largura toda do cartão; o destaque e o bloco de destino formam a
       própria faixa de baixo (grade no css da proposta de 1100px para
       cima), em vez da grade corpo + lado da produção. */
    raiz.innerHTML = api.painel({
      id: 'painel-bolsas', tag: 'Bolsas', icone: ICONE,
      titulo: 'Para onde vão as bolsas?',
      medida: 'Cada fita liga uma instância (à esquerda) a uma modalidade de bolsa (à direita): quanto mais grossa a fita, mais cotas seguem por aquele caminho.',
      corpo: svgHtml + api.slotInfo(dica) + mobileHtml,
      destaque: destaqueObj,
      extraHtml: destinosHtml,
      fonte: fonte,
    });

    /* ---------- Interação: realce dos caminhos + caixa de detalhe ----------
       O mesmo contrato da caixa padrão dos painéis (abre no hover ou no
       foco, clique/Enter/espaço fixa, Esc, × ou clique fora fecham), com
       conteúdo próprio: o padrão de ligarCaixaInfo fala em temas do plano
       de ação, que não é a leitura destas fitas. */
    const svgEl = raiz.querySelector('.ab-fx-svg');
    const slot = raiz.querySelector('.ab-info-slot');
    const info = slot ? slot.querySelector('.ab-info') : null;
    const dicaEl = slot ? slot.querySelector('.ab-info-dica') : null;
    const fitaG = {}, noG = {};
    raiz.querySelectorAll('.ab-fx-fita-g').forEach(function (g) { fitaG[g.getAttribute('data-fita')] = g; });
    raiz.querySelectorAll('.ab-fx-no').forEach(function (g) { noG[g.getAttribute('data-no')] = g; });

    function ligadas(el) {
      const i = el.getAttribute('data-fita');
      if (i !== null) {
        const l = links[Number(i)];
        return [el, noG[l.de], noG[l.para]];
      }
      const chave = el.getAttribute('data-no');
      const alvo = [el];
      links.forEach(function (l, j) {
        if (l.de === chave || l.para === chave) {
          alvo.push(fitaG[String(j)]);
          alvo.push(noG[l.de === chave ? l.para : l.de]);
        }
      });
      return alvo;
    }
    function realcar(el) {
      if (!svgEl) return;
      svgEl.classList.add('ab-fx-dim');
      ligadas(el).forEach(function (x) { if (x) x.classList.add('ab-fx-on'); });
    }
    function apagar() {
      if (!svgEl) return;
      svgEl.classList.remove('ab-fx-dim');
      raiz.querySelectorAll('.ab-fx-on').forEach(function (x) { x.classList.remove('ab-fx-on'); });
    }

    function cabInfo(selo, nomeHtml) {
      return '<div class="ab-info-cab"><span class="ab-info-selo" style="background:var(--uc-primary)">' + esc(selo) + '</span>'
        + '<b>' + nomeHtml + '</b>'
        + '<button type="button" class="ab-info-fechar" aria-label="Fechar">&times;</button></div>';
    }
    function listaInfo(itens) {
      return itens.length ? '<ul class="ab-info-lista">' + itens.join('') + '</ul>' : '';
    }
    function infoDe(el) {
      const i = el.getAttribute('data-fita');
      if (i !== null) {
        const l = links[Number(i)];
        const cor = corMod(l.para);
        return {
          cor: cor,
          html: cabInfo(rotuloGrupo(l.parte), swatch(cor) + esc(l.mod.nome))
            + '<p class="ab-info-linha"><b>' + esc(plural(l.cotas, 'cota', 'cotas')) + '</b> · ' + esc(fmtMoeda(l.valor)) + ' neste caminho.</p>'
            + '<p class="ab-info-linha">São ' + pcti(l.cotas, l.parte.cotas) + '% das cotas do ' + esc(rotuloGrupo(l.parte))
            + ' e ' + pcti(l.cotas, l.mod.cotas) + '% dessa modalidade na Rede toda.</p>',
        };
      }
      const chave = el.getAttribute('data-no');
      const p = partes.find(function (x) { return x.chave === chave; });
      if (p) {
        const dest = (p.destinos || []).map(function (d) { return fmtInt(d.cotas) + ' ' + minusculo(d.nome); }).join(' e ');
        return {
          cor: 'var(--uc-primary)',
          html: cabInfo(rotuloGrupo(p), esc(p.nome))
            + '<p class="ab-info-linha"><b>' + esc(plural(p.cotas, 'cota', 'cotas')) + '</b> · ' + esc(fmtCompacto(p.valor)) + ' · ' + pcti(p.cotas, totalCotas) + '% da Rede.</p>'
            + listaInfo((p.modalidades || []).map(function (m) {
              return '<li>' + swatch(corMod(m.chave)) + esc(m.nome) + ': ' + esc(plural(m.cotas, 'cota', 'cotas')) + '</li>';
            }))
            + (dest ? '<p class="ab-info-linha">Destino: ' + esc(dest) + '.</p>' : ''),
        };
      }
      const m = modPorChave[chave];
      if (!m) return null;
      const corM = corMod(m.chave);
      const porParte = links.filter(function (l) { return l.para === chave; })
        .slice().sort(function (a, b) { return b.cotas - a.cotas; });
      return {
        cor: corM,
        html: cabInfo(curtoMod(m.chave, m.nome), swatch(corM) + esc(m.nome))
          + '<p class="ab-info-linha"><b>' + esc(plural(m.cotas, 'cota', 'cotas')) + '</b> · ' + esc(fmtCompacto(m.valor)) + ' · ' + pcti(m.cotas, totalCotas) + '% das cotas da Rede.</p>'
          + listaInfo(porParte.map(function (l) {
            return '<li>' + esc(rotuloGrupo(l.parte)) + ': ' + esc(plural(l.cotas, 'cota', 'cotas')) + '</li>';
          })),
      };
    }

    let fixa = null;
    function mostrarInfo(el) {
      if (!info) return;
      const o = infoDe(el);
      if (!o) return;
      info.innerHTML = o.html;
      info.style.borderLeftColor = o.cor;
      info.classList.toggle('ab-fixa', fixa === el);
      info.hidden = false;
      if (dicaEl) dicaEl.hidden = true;
      const x = info.querySelector('.ab-info-fechar');
      if (x) x.addEventListener('click', function (e) { e.stopPropagation(); fechar(); });
    }
    function fechar() {
      fixa = null;
      if (info) { info.hidden = true; info.classList.remove('ab-fixa'); }
      if (dicaEl) dicaEl.hidden = false;
      apagar();
    }
    function alternar(el) {
      if (fixa === el) { fechar(); return; }
      fixa = el;
      apagar();
      realcar(el);
      mostrarInfo(el);
    }
    function entrar(el) { if (!fixa) { realcar(el); mostrarInfo(el); } }
    function sair() { if (!fixa) { fechar(); } }

    const interativos = [];
    Object.keys(fitaG).forEach(function (k) { interativos.push(fitaG[k]); });
    Object.keys(noG).forEach(function (k) { interativos.push(noG[k]); });
    interativos.forEach(function (el) {
      el.addEventListener('mouseenter', function () { entrar(el); });
      el.addEventListener('mouseleave', function () { sair(); });
      el.addEventListener('focus', function () { entrar(el); });
      el.addEventListener('blur', function () { sair(); });
      el.addEventListener('click', function (e) { e.stopPropagation(); alternar(el); });
      /* Elemento SVG não é <button>: Enter e espaço chamam o mesmo
         alternar do clique (o padrão de ligarCaixaInfo em abertura.js). */
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(el); }
      });
    });
    document.addEventListener('click', function (e) {
      if (fixa && svgEl && !svgEl.contains(e.target) && (!slot || !slot.contains(e.target))) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && info && !info.hidden) fechar();
    });

    /* O botão de ver todas as ligações (celular): mostra e esconde as
       linhas além das maiores; é revelação de conteúdo, por isso expõe o
       estado por aria-expanded. */
    const btn = raiz.querySelector('.ab-fx-vertodas');
    if (btn) {
      const extras = raiz.querySelectorAll('.ab-fx-mligas li[data-extra]');
      btn.addEventListener('click', function () {
        const abrir = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
        extras.forEach(function (li) { li.hidden = !abrir; });
        btn.textContent = abrir
          ? 'Mostrar só as ' + fmtInt(N_MAIORES) + ' maiores'
          : 'Ver todas as ' + fmtInt(ordenadas.length) + ' ligações';
      });
    }
  };
})();
