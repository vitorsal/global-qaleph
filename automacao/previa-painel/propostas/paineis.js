/* ======================================================================
   paineis.js: VARIANTES dos painéis de ODS e de políticas públicas da
   abertura, para comparação. Só a prévia local carrega este arquivo.

   Cada variante é `function (a, r)` (a = resumo.analises, r = o resumo
   inteiro) que devolve o HTML do painel, montado com a mesma API dos painéis
   de produção (`window.CGT_ABERTURA_API`: painel, destaque, barra, cores,
   formatadores). Registro em `window.CGT_ABERTURA_VARIANTES_EXTRA`, e a
   abertura escolhe por `?ods=nome` e `?politicas=nome`.

   Modelos:
     ODS        mosaico  (os 17 selos em grade, tinta pela presença)
                matriz   (tema x ODS, pontos coloridos)
                barras   (como era: as oito mais citadas)
                degraus  (os selos agrupados por número de temas)
     Políticas  matriz   (política x tema, pontos)
                nuvem    (siglas com tamanho pelo número de temas)
                barras   (como era: as oito mais citadas)
                donut    (anel por nível, com as siglas de cada nível)
   ====================================================================== */
(function () {
  'use strict';

  function api() { return window.CGT_ABERTURA_API; }
  function esc(s) { return api().esc(s); }

  /** Os temas na ordem, com nome curto para cabeçalho. */
  function temasDe(r) {
    return (r.temas || []).slice().sort(function (x, y) { return Number(x.numero) - Number(y.numero); });
  }
  function curto(nome) {
    return String(nome || '').split(/ e | para | das | de /)[0];
  }
  function siglas(lista) {
    return (lista || []).map(function (s) { return String(s).trim().toUpperCase(); });
  }
  function nomeCurtoOds(nome) {
    return String(nome || '').replace(' e agricultura sustentável', '').replace('Ação contra a mudança global do clima', 'Ação climática')
      .replace('Indústria, inovação e infraestrutura', 'Indústria e inovação').replace('Trabalho decente e crescimento econômico', 'Trabalho decente')
      .replace('Consumo e produção responsáveis', 'Consumo responsável').replace('Paz, justiça e instituições eficazes', 'Paz e justiça')
      .replace('Parcerias e meios de implementação', 'Parcerias').replace('Cidades e comunidades sustentáveis', 'Cidades sustentáveis')
      .replace('Energia limpa e acessível', 'Energia limpa').replace('Redução das desigualdades', 'Menos desigualdade');
  }

  /* ---------- O destaque e a fonte, iguais aos de produção ---------- */
  function destaqueOds(a) {
    const A = api(), ods = a.ods || { itens: [], temas: 0, ausentes: [] };
    const lid = A.lideres(ods.itens, 'temas', function (i) { return i.nome.split(' e ')[0].split(',')[0] + ' (' + i.num + ')'; });
    const ausentes = (ods.ausentes || []).map(function (x) { return x.nome + ' (' + x.num + ')'; }).join(', ');
    return {
      icone: 'fi-rr-globe', numero: A.fmtInt(ods.itens.length), unidade: ' de 17',
      texto: 'ODS estão na proposta. '
        + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' atravessam ' : ' atravessa ') + lid.n + ' dos ' + ods.temas + ' temas.' : '')
        + (ausentes ? ' Fora: ' + ausentes + '.' : ''),
    };
  }
  function destaquePol(a) {
    const A = api(), pol = a.politicas || { itens: [], temas: 0, total: 0 };
    const lid = A.lideres(pol.itens, 'temas', function (i) { return i.sigla; });
    return {
      icone: 'fi-rr-document', numero: A.fmtInt(pol.total), unidade: ' políticas',
      texto: 'citadas na proposta. ' + (lid.n ? lid.texto + (lid.texto.indexOf(' e ') > 0 ? ' estão' : ' está') + ' em ' + lid.n + ' dos ' + pol.temas + ' temas.' : ''),
    };
  }
  const FONTE_ODS = 'ODS declarados em cada tema do plano de ação da proposta aprovada.';
  const FONTE_POL = 'Anexo IV do Edital CAPES-Global.edu; vínculo declarado no plano de ação de cada tema.';
  const CAB_ODS = { tag: 'ODS', titulo: 'Quais ODS a Rede mais aborda?' };
  const CAB_POL = { tag: 'Políticas públicas', titulo: 'A quais políticas públicas a proposta responde?' };

  function legendaTemas(r) {
    return '<p class="pv-legenda">' + temasDe(r).map(function (t) {
      return '<b>T' + esc(t.numero) + '</b> ' + esc(t.tema);
    }).join(' · ') + '</p>';
  }

  /* ==================================================================
   * ODS
   * ================================================================== */

  /** 1. Mosaico: os 17 selos em grade; a tinta diz em quantos temas. */
  function odsMosaico(a, r) {
    const A = api(), ods = a.ods || { itens: [] };
    const porNum = {};
    ods.itens.forEach(function (i) { porNum[i.num] = i; });
    (ods.ausentes || []).forEach(function (i) { porNum[i.num] = porNum[i.num] || { num: i.num, nome: i.nome, temas: 0 }; });
    let html = '<div class="pv-mosaico" role="list" aria-label="Os 17 ODS">';
    for (let n = 1; n <= 17; n++) {
      const i = porNum[n] || { num: n, nome: 'ODS ' + n, temas: 0 };
      const t = A.num(i.temas);
      html += '<div class="pv-selo pv-nivel-' + t + '" role="listitem" style="--cor:' + A.ODS_COR[n] + '" title="' + esc(i.nome) + ': ' + (t ? A.plural(t, 'tema', 'temas') : 'não aparece') + '">'
        + '<span class="pv-selo-num">' + n + '</span>'
        + '<span class="pv-selo-nome">' + esc(nomeCurtoOds(i.nome)) + '</span>'
        + (t ? '<span class="pv-selo-n" aria-label="' + A.plural(t, 'tema', 'temas') + '">' + t + '</span>' : '')
        + '</div>';
    }
    html += '</div><p class="pv-legenda">Cor cheia: em 2 ou 3 temas. Clara: em 1 tema. Cinza: não aparece. O canto diz em quantos temas.</p>';
    return A.painel({ id: 'painel-ods', tag: CAB_ODS.tag, titulo: CAB_ODS.titulo,
      medida: 'Os 17 Objetivos de Desenvolvimento Sustentável; a tinta diz em quantos dos ' + ods.temas + ' temas cada um aparece.',
      corpo: html, destaque: destaqueOds(a), fonte: FONTE_ODS });
  }

  /** 2. Matriz tema x ODS: um ponto colorido onde o tema cita o ODS. */
  function odsMatriz(a, r) {
    const A = api(), ods = a.ods || { itens: [] }, temas = temasDe(r);
    const cont = {};
    ods.itens.forEach(function (i) { cont[i.num] = i.temas; });
    let html = '<div class="pv-rolagem"><table class="pv-matriz pv-matriz-ods"><thead><tr><th scope="col" class="pv-canto"></th>';
    for (let n = 1; n <= 17; n++) html += '<th scope="col"><span class="pv-ods-cab" style="background:' + A.ODS_COR[n] + '">' + n + '</span></th>';
    html += '</tr></thead><tbody>';
    temas.forEach(function (t) {
      const tem = (t.ods || []).map(Number);
      html += '<tr><th scope="row" title="' + esc(t.tema) + '"><b>T' + esc(t.numero) + '</b> ' + esc(curto(t.tema)) + '</th>';
      for (let n = 1; n <= 17; n++) {
        html += tem.indexOf(n) >= 0
          ? '<td><span class="pv-ponto" style="background:' + A.ODS_COR[n] + '" title="' + esc(t.tema) + ' cita o ODS ' + n + '"></span></td>'
          : '<td><span class="pv-ponto pv-vazio"></span></td>';
      }
      html += '</tr>';
    });
    html += '<tr class="pv-total"><th scope="row">temas</th>';
    for (let n = 1; n <= 17; n++) html += '<td>' + (cont[n] || '·') + '</td>';
    html += '</tr></tbody></table></div>' + legendaTemas(r);
    return A.painel({ id: 'painel-ods', tag: CAB_ODS.tag, titulo: CAB_ODS.titulo,
      medida: 'Cada linha é um tema do plano de ação; cada coluna, um ODS. O ponto marca onde o tema cita o objetivo.',
      corpo: html, destaque: destaqueOds(a), fonte: FONTE_ODS });
  }

  /** Como era: barras, as oito mais citadas (o painel de produção até 02/10/2026). */
  function odsBarras(a, r) {
    const A = api(), ods = a.ods || { itens: [], temas: 0 };
    const max = Math.max(1, A.num(ods.temas));
    const html = '<ul class="ab-barras">' + ods.itens.slice(0, 8).map(function (i) {
      const cor = A.ODS_COR[i.num] || 'var(--uc-primary)';
      return A.barra('<i class="ab-ods" style="background:' + cor + '">' + esc(i.num) + '</i>' + esc(i.nome),
        A.plural(i.temas, 'tema', 'temas'), A.num(i.temas) / max * 100, cor);
    }).join('') + '</ul>'
      + (ods.itens.length > 8 ? '<p class="ab-nota">Mais ' + A.plural(ods.itens.length - 8, 'ODS aparece', 'ODS aparecem') + ' em 1 tema.</p>' : '');
    return A.painel({ id: 'painel-ods', tag: CAB_ODS.tag, titulo: CAB_ODS.titulo,
      medida: 'Em quantos dos ' + ods.temas + ' temas do plano de ação cada Objetivo de Desenvolvimento Sustentável aparece.',
      corpo: html, destaque: destaqueOds(a), fonte: FONTE_ODS });
  }

  /** 4. Degraus: os selos agrupados por número de temas, do mais transversal ao ausente. */
  function odsDegraus(a, r) {
    const A = api(), ods = a.ods || { itens: [], temas: 0, ausentes: [] };
    const niveis = {};
    ods.itens.forEach(function (i) { (niveis[i.temas] = niveis[i.temas] || []).push(i); });
    const ausentes = (ods.ausentes || []).map(function (i) { return { num: i.num, nome: i.nome, temas: 0 }; });
    const ordem = [];
    for (let t = A.num(ods.temas); t >= 1; t--) if (niveis[t] && niveis[t].length) ordem.push({ t: t, itens: niveis[t] });
    if (ausentes.length) ordem.push({ t: 0, itens: ausentes });
    const html = '<div class="pv-degraus">' + ordem.map(function (n, idx) {
      return '<div class="pv-degrau' + (idx === 0 ? ' pv-degrau-topo' : '') + (n.t === 0 ? ' pv-degrau-ausente' : '') + '">'
        + '<div class="pv-degrau-cab"><b>' + (n.t ? 'em ' + A.plural(n.t, 'tema', 'temas') : 'não aparece') + '</b><span>' + A.plural(n.itens.length, 'ODS', 'ODS') + '</span></div>'
        + '<div class="pv-degrau-selos">' + n.itens.map(function (i) {
          return '<span class="pv-mini-selo" style="--cor:' + A.ODS_COR[i.num] + '" title="' + esc(i.nome) + '"><b>' + i.num + '</b><i>' + esc(nomeCurtoOds(i.nome)) + '</i></span>';
        }).join('') + '</div>'
        + '</div>';
    }).join('') + '</div>';
    return A.painel({ id: 'painel-ods', tag: CAB_ODS.tag, titulo: CAB_ODS.titulo,
      medida: 'Os ODS agrupados por em quantos dos ' + ods.temas + ' temas aparecem: do mais transversal ao ausente.',
      corpo: html, destaque: destaqueOds(a), fonte: FONTE_ODS });
  }

  /* ==================================================================
   * Políticas públicas
   * ================================================================== */

  /** 1. Matriz política x tema. */
  function polMatriz(a, r) {
    const A = api(), pol = a.politicas || { itens: [] }, temas = temasDe(r);
    const porTema = temas.map(function (t) { return siglas(t.politicas); });
    let html = '<div class="pv-rolagem"><table class="pv-matriz pv-matriz-pol"><thead><tr><th scope="col" class="pv-canto">política</th>'
      + temas.map(function (t) { return '<th scope="col" title="' + esc(t.tema) + '">T' + esc(t.numero) + '</th>'; }).join('')
      + '<th scope="col">temas</th></tr></thead><tbody>';
    pol.itens.forEach(function (i) {
      html += '<tr><th scope="row" title="' + esc(i.nome) + '"><b>' + esc(i.sigla) + '</b><span class="pv-nome">' + esc(i.nome) + '</span></th>'
        + porTema.map(function (lista, k) {
          return lista.indexOf(i.sigla) >= 0
            ? '<td><span class="pv-ponto pv-ponto-rede" title="' + esc(temas[k].tema) + '"></span></td>'
            : '<td><span class="pv-ponto pv-vazio"></span></td>';
        }).join('')
        + '<td class="pv-num">' + i.temas + '</td></tr>';
    });
    html += '</tbody></table></div>' + legendaTemas(r);
    return A.painel({ id: 'painel-politicas', tag: CAB_POL.tag, titulo: CAB_POL.titulo,
      medida: 'Cada linha é uma política ou estratégia nacional do Anexo IV; cada coluna, um tema. O ponto marca onde o tema a cita.',
      corpo: html, destaque: destaquePol(a), fonte: FONTE_POL });
  }

  /** 2. Nuvem de siglas: tamanho e cor pelo número de temas. */
  function polNuvem(a, r) {
    const A = api(), pol = a.politicas || { itens: [], temas: 0 };
    const itens = pol.itens.slice().sort(function (x, y) { return y.temas - x.temas || x.sigla.localeCompare(y.sigla); });
    const html = '<div class="pv-nuvem">' + itens.map(function (i) {
      return '<span class="pv-tag pv-tag-' + Math.min(3, A.num(i.temas)) + '" title="' + esc(i.nome) + ': ' + A.plural(i.temas, 'tema', 'temas') + '">' + esc(i.sigla) + '<small>' + i.temas + '</small></span>';
    }).join('') + '</div>'
      + '<p class="pv-legenda">Quanto maior e mais escura a sigla, mais temas a citam. Passe o mouse para ver o nome por extenso.</p>';
    return A.painel({ id: 'painel-politicas', tag: CAB_POL.tag, titulo: CAB_POL.titulo,
      medida: 'As políticas e estratégias nacionais do Anexo IV citadas na proposta; o tamanho da sigla é o número de temas que a citam.',
      corpo: html, destaque: destaquePol(a), fonte: FONTE_POL });
  }

  /** Como era: barras, as oito mais citadas (o painel de produção até 02/10/2026). */
  function polBarras(a, r) {
    const A = api(), pol = a.politicas || { itens: [], temas: 0, total: 0 };
    const max = Math.max(1, A.num(pol.temas));
    const html = '<ul class="ab-barras">' + pol.itens.slice(0, 8).map(function (i) {
      return A.barra('<b class="ab-sigla">' + esc(i.sigla) + '</b>' + esc(i.nome),
        A.plural(i.temas, 'tema', 'temas'), A.num(i.temas) / max * 100, 'var(--uc-primary)', i.nome);
    }).join('') + '</ul>'
      + (pol.itens.length > 8 ? '<p class="ab-nota">Mais ' + A.fmtInt(pol.itens.length - 8) + ' políticas aparecem em 1 tema.</p>' : '');
    return A.painel({ id: 'painel-politicas', tag: CAB_POL.tag, titulo: CAB_POL.titulo,
      medida: 'Políticas e estratégias nacionais do Anexo IV do edital, por número de temas que as citam.',
      corpo: html, destaque: destaquePol(a), fonte: FONTE_POL });
  }

  /** 4. Anel por nível de transversalidade, com as siglas de cada nível. */
  function polDonut(a, r) {
    const A = api(), pol = a.politicas || { itens: [], temas: 0, total: 0 };
    const niveis = {};
    pol.itens.forEach(function (i) { (niveis[i.temas] = niveis[i.temas] || []).push(i); });
    const ordem = Object.keys(niveis).map(Number).sort(function (x, y) { return y - x; });
    const total = pol.itens.length || 1;
    const C = 70, R = 60, r0 = 40;
    const cores = ['var(--uc-primary)', 'var(--pv-verde-2)', 'var(--pv-verde-3)', 'var(--pv-verde-4)'];
    let ang = 0, fatias = '';
    function pt(raio, g) { const q = (g - 90) * Math.PI / 180; return [C + raio * Math.cos(q), C + raio * Math.sin(q)]; }
    ordem.forEach(function (t, k) {
      const n = niveis[t].length, a0 = ang, a1 = ang + 360 * n / total - 1.5;
      ang += 360 * n / total;
      const grande = (a1 - a0) > 180 ? 1 : 0;
      const p0 = pt(R, a0), p1 = pt(R, a1), p2 = pt(r0, a1), p3 = pt(r0, a0);
      fatias += '<path d="M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' A' + R + ',' + R + ' 0 ' + grande + ' 1 ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1)
        + ' L' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + ' A' + r0 + ',' + r0 + ' 0 ' + grande + ' 0 ' + p3[0].toFixed(1) + ',' + p3[1].toFixed(1) + ' Z" fill="' + cores[Math.min(k, 3)] + '"><title>'
        + A.plural(n, 'política', 'políticas') + ' em ' + A.plural(t, 'tema', 'temas') + '</title></path>';
    });
    const svg = '<svg class="pv-donut" viewBox="0 0 140 140" role="img" aria-label="Políticas por número de temas que as citam">' + fatias
      + '<text class="pv-donut-centro" x="70" y="66" text-anchor="middle">' + pol.itens.length + '</text>'
      + '<text class="pv-donut-sub" x="70" y="82" text-anchor="middle">políticas</text></svg>';
    const lista = '<ul class="pv-donut-lista">' + ordem.map(function (t, k) {
      const l = niveis[t].slice().sort(function (x, y) { return x.sigla.localeCompare(y.sigla); });
      return '<li><span class="pv-donut-cor" style="background:' + cores[Math.min(k, 3)] + '"></span>'
        + '<div><b>' + A.plural(l.length, 'política', 'políticas') + '</b> em ' + A.plural(t, 'tema', 'temas')
        + '<span class="pv-donut-siglas">' + l.map(function (i) { return '<span title="' + esc(i.nome) + '">' + esc(i.sigla) + '</span>'; }).join(', ') + '</span></div></li>';
    }).join('') + '</ul>';
    return A.painel({ id: 'painel-politicas', tag: CAB_POL.tag, titulo: CAB_POL.titulo,
      medida: 'Quantas políticas do Anexo IV são transversais (citadas por vários temas) e quantas são de um tema só.',
      corpo: '<div class="pv-donut-caixa">' + svg + lista + '</div>', destaque: destaquePol(a), fonte: FONTE_POL });
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA = {
    ods: { barras: odsBarras, mosaico: odsMosaico, matriz: odsMatriz, degraus: odsDegraus },
    politicas: { barras: polBarras, matriz: polMatriz, nuvem: polNuvem, donut: polDonut },
  };

  /* A lista que a página de comparação mostra. */
  window.CGT_ABERTURA_PAINEIS_LISTA = {
    ods: [
      { chave: 'barras', nome: 'Como era: barras', antes: true, ideia: 'Uma barra por ODS, as oito mais citadas, com o selo na cor oficial.' },
      { chave: 'mosaico', nome: 'Modelo 1: Mosaico dos 17 selos', ideia: 'Os 17 ODS em grade, como a ONU os apresenta. A tinta diz em quantos temas cada um aparece; o ausente fica cinza. Vê-se o conjunto inteiro de uma vez.' },
      { chave: 'matriz', nome: 'Modelo 2: Matriz tema × ODS', ideia: 'Quatro linhas (os temas) por dezessete colunas (os ODS). Mostra não só quais ODS, mas qual tema cobre cada um, e a soma embaixo.' },
      { chave: 'roda', nome: 'Modelo 3: Roda dos ODS (escolhido, em produção)', producao: true, ideia: 'A roda oficial dos ODS: cada fatia é um objetivo, e a altura dela é o número de temas que o citam. Passe o mouse ou toque numa fatia: abre a caixa com o nome e os temas; um clique fixa, outro fecha.' },
      { chave: 'degraus', nome: 'Modelo 4: Degraus por transversalidade', ideia: 'Os selos agrupados em degraus: os que atravessam 3 temas, os que estão em 2, os de 1, e o ausente. A pergunta "quais são transversais?" respondida de cara.' },
    ],
    politicas: [
      { chave: 'barras', nome: 'Como era: barras', antes: true, ideia: 'Uma barra por política, as oito mais citadas, sigla e nome.' },
      { chave: 'matriz', nome: 'Modelo 1: Matriz política × tema', ideia: 'As 21 políticas em linhas e os 4 temas em colunas; o ponto marca a citação. Mostra qual tema responde a qual política, e a soma por linha.' },
      { chave: 'nuvem', nome: 'Modelo 2: Nuvem de siglas', ideia: 'As siglas com tamanho e cor pelo número de temas que as citam. Compacta; o nome por extenso aparece ao passar o mouse.' },
      { chave: 'blocos', nome: 'Modelo 3: Blocos por nível (escolhido, em produção)', producao: true, ideia: 'Blocos proporcionais, em três faixas: as políticas citadas por 3 temas (grandes, com o nome), por 2 e por 1. Passe o mouse ou toque num bloco: abre a caixa com o nome por extenso e os temas; um clique fixa, outro fecha.' },
      { chave: 'donut', nome: 'Modelo 4: Anel por transversalidade', ideia: 'Um anel com três fatias (quantas políticas estão em 3, 2 ou 1 tema) e, ao lado, as siglas de cada fatia. A mensagem é direta: a maioria é específica de um tema.' },
    ],
  };
})();
