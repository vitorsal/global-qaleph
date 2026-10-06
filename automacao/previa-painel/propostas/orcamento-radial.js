/* orcamento-radial.js: proposta F, "Anéis", para a visualização do orçamento
   na abertura pública da rede (prévia local, 05/10/2026).

   Um gráfico radial de anéis concêntricos (sunburst) desenhado em SVG, com
   arcos calculados aqui, sem biblioteca:
     centro         o total da Rede e o período
     anel de dentro temas (SERIE_COR[0..3]) e Comitê Gestor (cinza do tema)
     anel do meio   cada destino repartido por rubrica (COR_RUBRICA)
     anel de fora   cada tema repartido pelas instituições participantes (pelo
                    rateio dos PPGs) e o Comitê Gestor por instituição
   Cada arco é focável e tem rótulo; passar ou focar escreve nome, valor e
   parcela numa legenda viva ao lado (nada flutua). Clicar num tema ou no
   Comitê "aproxima": o centro vira o destino, o anel de dentro são as
   rubricas dele, o do meio as instituições, e o de fora os programas (botões
   que abrem a caixa do PPG) ou, no Comitê, as rubricas de cada instituição.
   Ao lado, a tabela de leitura; abaixo, os exercícios em cinco colunas e o
   Comitê Gestor por instituição. Tudo vem de `publico/resumo` (r).
   Registrada em window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.radial; entra
   por ?orcamento=radial. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  const ORDEM = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
  const NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const CURTO = { missoes_trabalho: 'Missões', acoes_institucionais: 'Ações', manutencao_projetos: 'Manutenção', bolsas: 'Bolsas' };
  const TAU = Math.PI * 2;
  const INICIO = -Math.PI / 2;

  function f2(v) { return (Math.round(v * 100) / 100).toString(); }
  function ponto(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  /** O caminho de um arco de coroa entre os raios r0 e r1 e os ângulos a0 e a1 (radianos, horário a partir do topo). */
  function caminhoArco(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 >= TAU - 1e-6) {
      const meio = a0 + Math.PI;
      return caminhoArco(cx, cy, r0, r1, a0, meio) + ' ' + caminhoArco(cx, cy, r0, r1, meio, a1);
    }
    const grande = (a1 - a0) > Math.PI ? 1 : 0;
    const p1 = ponto(cx, cy, r1, a0), p2 = ponto(cx, cy, r1, a1);
    const p3 = ponto(cx, cy, r0, a1), p4 = ponto(cx, cy, r0, a0);
    return 'M' + f2(p1[0]) + ',' + f2(p1[1])
      + ' A' + f2(r1) + ',' + f2(r1) + ' 0 ' + grande + ' 1 ' + f2(p2[0]) + ',' + f2(p2[1])
      + ' L' + f2(p3[0]) + ',' + f2(p3[1])
      + ' A' + f2(r0) + ',' + f2(r0) + ' 0 ' + grande + ' 0 ' + f2(p4[0]) + ',' + f2(p4[1]) + ' Z';
  }
  /** Texto branco ou tinta sobre uma cor de fundo, pela luminância. */
  function textoSobre(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return '#ffffff';
    const n = parseInt(m[1], 16);
    const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    return l > 0.6 ? '#1a1a1a' : '#ffffff';
  }
  const EXTENSO = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos) {
    const q = Number(n) || 0;
    return (q >= 0 && q <= 10 ? EXTENSO[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['radial'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA, SERIE = api.SERIE_COR;
    raiz.classList.add('orc-radial');

    function pc(parte, todo) { return todo ? (num(parte) / num(todo)) * 100 : 0; }
    function fmtPct(x, casas) {
      return num(x).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }) + '%';
    }
    function swatch(cor, forma) {
      return '<span class="orc-sw' + (forma === 'ponto' ? ' orc-sw-ponto' : '') + '" style="background:' + esc(cor) + '" aria-hidden="true"></span>';
    }
    function periodo(valores) {
      const com = anos.filter(function (_, i) { return num((valores || [])[i]) > 0; });
      return com.length ? (com[0] === com[com.length - 1] ? String(com[0]) : com[0] + ' a ' + com[com.length - 1]) : '';
    }

    /* ---------- Os dados ---------- */
    const anos = r.anos || [];
    const resumo = r.resumo || {};
    const total = num(resumo.total);
    const totalTemas = num(resumo.total_temas);
    const rubricasRede = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: NOME[k], total: l ? num(l.total) : 0, cor: COR[k] };
    });
    const comite = r.comite || {};
    const totalComite = num(comite.total);
    const ies = (r.ies || []).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, papelIes = {}, nomeIes = {}, ordemIes = {};
    ies.forEach(function (i, idx) { corIes[i.sigla] = i.cor || '#999999'; papelIes[i.sigla] = i.papel; nomeIes[i.sigla] = i.nome; ordemIes[i.sigla] = idx; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const ppgs = r.ppgs || [];
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g.chave === chave; }) || null; }
    const notaRateio = (r.ppgs_orcamento && r.ppgs_orcamento.nota) || '';
    const fonteRateio = (r.ppgs_orcamento && r.ppgs_orcamento.fonte) || '';

    // Os temas, com rubricas, exercícios, programas e a parcela de cada instituição.
    const temas = (r.temas || []).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); }).map(function (t, i) {
      const tot = linhaRubrica(t.rubricas, 'Total');
      const rub = {};
      ORDEM.forEach(function (k) { const l = linhaRubrica(t.rubricas, k); rub[k] = { total: l ? num(l.total) : 0, valores: (l && l.valores) || [] }; });
      const lista = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const porIes = {};
      lista.forEach(function (p) {
        const o = porIes[p.ies] = porIes[p.ies] || { sigla: p.ies, ppgs: [], total: 0 };
        o.ppgs.push(p);
        o.total += num(p.orcamento && p.orcamento.totais && p.orcamento.totais.total);
      });
      const siglas = Object.keys(porIes).sort(function (a, b) { return num(ordemIes[a]) - num(ordemIes[b]); });
      return {
        chave: 'tema-' + t.numero, numero: t.numero, nome: t.tema, coordenador: t.coordenador || '',
        cor: SERIE[i % SERIE.length], total: tot ? num(tot.total) : 0, valores: (tot && tot.valores) || [],
        rubricas: rub, ppgs: lista, porIes: siglas.map(function (s) { return porIes[s]; }),
        somaPpgs: lista.reduce(function (s, p) { return s + num(p.orcamento && p.orcamento.totais && p.orcamento.totais.total); }, 0),
        bolsas: grupo('tema-' + t.numero),
      };
    });
    // O Comitê Gestor por instituição.
    const RUB_CG = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
    const insts = (comite.instituicoes || []).map(function (inst) {
      const tot = linhaRubrica(inst.rubricas, 'Total');
      const rub = {};
      RUB_CG.forEach(function (k) { const l = linhaRubrica(inst.rubricas, k); rub[k] = { total: l ? num(l.total) : 0, valores: (l && l.valores) || [] }; });
      return { sigla: inst.ies, papel: inst.papel || papelIes[inst.ies] || '', total: tot ? num(tot.total) : 0, valores: (tot && tot.valores) || [], rubricas: rub };
    }).sort(function (a, b) { return num(ordemIes[a.sigla]) - num(ordemIes[b.sigla]); });
    const cgRubricas = {};
    RUB_CG.forEach(function (k) {
      cgRubricas[k] = { total: insts.reduce(function (s, i) { return s + i.rubricas[k].total; }, 0),
        valores: anos.map(function (_, j) { return insts.reduce(function (s, i) { return s + num(i.rubricas[k].valores[j]); }, 0); }) };
    });
    const cgValores = anos.map(function (_, j) { return insts.reduce(function (s, i) { return s + num(i.valores[j]); }, 0); });
    const cg = { chave: 'cg', nome: 'Comitê Gestor', total: totalComite, valores: cgValores, rubricas: cgRubricas, insts: insts, bolsas: grupo('comite_gestor') };
    const bolsasRede = grupo('rede');
    // Por exercício: o total, a parte dos temas e a do Comitê, e cada destino.
    const porAno = anos.map(function (a, j) {
      const partes = temas.map(function (t) { return { chave: t.chave, nome: t.nome, cor: t.cor, valor: num(t.valores[j]) }; });
      partes.push({ chave: 'cg', nome: 'Comitê Gestor', cor: null, valor: num(cgValores[j]) });
      const soTemas = partes.slice(0, -1).reduce(function (s, p) { return s + p.valor; }, 0);
      const rub = {};
      ORDEM.forEach(function (k) {
        rub[k] = temas.reduce(function (s, t) { return s + num(t.rubricas[k].valores[j]); }, 0) + num(cgRubricas[k].valores[j]);
      });
      return { ano: a, total: soTemas + num(cgValores[j]), temas: soTemas, cg: num(cgValores[j]), partes: partes, rubricas: rub };
    });
    const maxAno = Math.max.apply(null, porAno.map(function (a) { return a.total; }).concat([1]));
    const iMax = porAno.findIndex(function (a) { return a.total === maxAno; });
    const anoTemas = anos.find(function (_, j) { return temas.some(function (t) { return num(t.valores[j]) > 0; }); });
    const soComite = anos.filter(function (a) { return anoTemas && a < anoTemas; });
    const maiorTema = temas.slice().sort(function (a, b) { return b.total - a.total; })[0] || null;

    /* ---------- O modelo dos anéis ----------
       Cada arco: chave única, pai (chave do arco de que é parte), nome, valor,
       cor (fixa, ou null para o cinza do tema), a ação do clique
       ('aproximar', 'ppg' ou nenhuma) e o que a legenda viva escreve. */
    const modo = { tipo: 'rede', alvo: null };
    function arcoTema(t) {
      return { chave: t.chave, pai: 'rede', nome: t.numero + '. ' + t.nome, valor: t.total, cor: t.cor, acao: 'aproximar',
        rotulo: String(t.numero), tipo: 'Tema', pct: fmtPct(pc(t.total, total), 1) + ' da Rede',
        extra: plural(t.ppgs.length, 'programa', 'programas') + ' em ' + plural(t.porIes.length, 'instituição', 'instituições')
          + (t.bolsas ? ' · ' + plural(t.bolsas.cotas, 'cota de bolsa', 'cotas de bolsa') : '') + ' · ' + periodo(t.valores) };
    }
    function arcoCg() {
      return { chave: 'cg', pai: 'rede', nome: 'Comitê Gestor', valor: totalComite, cor: null, acao: 'aproximar',
        rotulo: 'CG', tipo: 'Gestão da Rede', pct: fmtPct(pc(totalComite, total), 1) + ' da Rede',
        extra: plural(insts.length, 'instituição', 'instituições') + (cg.bolsas ? ' · ' + plural(cg.bolsas.cotas, 'cota de bolsa', 'cotas de bolsa') : '') + ' · ' + periodo(cgValores) };
    }
    /** `de` é "do tema 2" ou "do Comitê Gestor": entra no tipo e na parcela. */
    function arcosRubricas(pai, de, rub, totalPai, chaves) {
      return chaves.filter(function (k) { return rub[k] && rub[k].total > 0; }).map(function (k) {
        return { chave: pai + '/' + k, pai: pai, nome: NOME[k], valor: rub[k].total, cor: COR[k], acao: null,
          rotulo: CURTO[k], tipo: 'Rubrica ' + de,
          pct: fmtPct(pc(rub[k].total, totalPai), 1) + ' ' + de + ' · ' + fmtPct(pc(rub[k].total, total), 1) + ' da Rede',
          extra: periodo(rub[k].valores) };
      });
    }
    function arcosIesTema(t) {
      return t.porIes.map(function (o) {
        return { chave: t.chave + '/ies/' + o.sigla, pai: t.chave, nome: o.sigla, valor: o.total, cor: corIes[o.sigla], acao: null,
          rotulo: o.sigla, tipo: (papelIes[o.sigla] === 'coordenadora' ? 'Coordenadora' : 'Associada') + ' no tema ' + t.numero,
          pct: fmtPct(pc(o.total, t.somaPpgs), 1) + ' do tema, pelo rateio dos programas',
          extra: plural(o.ppgs.length, 'programa', 'programas') + (nomeIes[o.sigla] ? ' · ' + nomeIes[o.sigla] : '') };
      });
    }
    function arcosIesCg() {
      return insts.map(function (i) {
        return { chave: 'cg/ies/' + i.sigla, pai: 'cg', nome: i.sigla, valor: i.total, cor: corIes[i.sigla], acao: null,
          rotulo: i.sigla, tipo: (i.papel === 'coordenadora' ? 'Coordenadora' : 'Associada') + ' no Comitê Gestor',
          pct: fmtPct(pc(i.total, totalComite), 1) + ' do Comitê · ' + fmtPct(pc(i.total, total), 1) + ' da Rede',
          extra: RUB_CG.filter(function (k) { return i.rubricas[k].total > 0; }).map(function (k) { return CURTO[k] + ' ' + fmtCompacto(i.rubricas[k].total); }).join(' · ') };
      });
    }
    function arcosPpgs(t) {
      const lista = [];
      t.porIes.forEach(function (o) {
        o.ppgs.forEach(function (p) {
          const v = num(p.orcamento && p.orcamento.totais && p.orcamento.totais.total);
          const idx = ppgs.indexOf(p);
          lista.push({ chave: t.chave + '/ppg/' + idx, pai: t.chave + '/ies/' + o.sigla, nome: p.ppg, valor: v, cor: corIes[o.sigla], acao: 'ppg', ppg: idx,
            rotulo: '', tipo: 'Programa, ' + o.sigla + (p.nota ? ', nota ' + p.nota : ''),
            pct: fmtPct(pc(v, t.somaPpgs), 1) + ' do tema, pelo rateio',
            extra: p.orcamento && p.orcamento.totais ? 'Bolsas ' + fmtCompacto(p.orcamento.totais.bolsas) + ' · Missões ' + fmtCompacto(p.orcamento.totais.missoes_trabalho)
              + ' · Manutenção ' + fmtCompacto(p.orcamento.totais.manutencao_projetos) : '' });
        });
      });
      return lista;
    }
    function arcosRubricasIesCg() {
      const lista = [];
      insts.forEach(function (i) {
        RUB_CG.forEach(function (k) {
          if (i.rubricas[k].total <= 0) return;
          lista.push({ chave: 'cg/ies/' + i.sigla + '/' + k, pai: 'cg/ies/' + i.sigla, nome: NOME[k] + ', ' + i.sigla, valor: i.rubricas[k].total, cor: COR[k], acao: null,
            rotulo: '', tipo: 'Rubrica de ' + i.sigla + ' no Comitê Gestor',
            pct: fmtPct(pc(i.rubricas[k].total, i.total), 1) + ' de ' + i.sigla + ' no Comitê', extra: periodo(i.rubricas[k].valores) });
        });
      });
      return lista;
    }
    /** Os três anéis e o centro para o modo atual. */
    function modelo() {
      if (modo.tipo === 'tema') {
        const t = modo.alvo;
        return {
          centro: { rotulo: 'Tema ' + t.numero, valor: fmtCompacto(t.total), sub: fmtPct(pc(t.total, total), 1) + ' da Rede', volta: true, cor: t.cor,
            nome: t.nome, descricao: t.nome + ': ' + fmtMoeda(t.total) + '. Voltar à Rede.' },
          aneis: [arcosRubricas(t.chave, 'do tema ' + t.numero, t.rubricas, t.total, ORDEM), arcosIesTema(t), arcosPpgs(t)],
          raiz: t.chave, pesos: [0.343, 0.5, 0.514, 0.664, 0.679, 0.9],
        };
      }
      if (modo.tipo === 'cg') {
        return {
          centro: { rotulo: 'Comitê Gestor', valor: fmtCompacto(totalComite), sub: fmtPct(pc(totalComite, total), 1) + ' da Rede', volta: true, cor: null,
            nome: 'Comitê Gestor', descricao: 'Comitê Gestor: ' + fmtMoeda(totalComite) + '. Voltar à Rede.' },
          aneis: [arcosRubricas('cg', 'do Comitê Gestor', cgRubricas, totalComite, RUB_CG), arcosIesCg(), arcosRubricasIesCg()],
          raiz: 'cg', pesos: [0.343, 0.5, 0.514, 0.664, 0.679, 0.9],
        };
      }
      const anel1 = temas.map(arcoTema).concat([arcoCg()]);
      const anel2 = [], anel3 = [];
      temas.forEach(function (t) { anel2.push.apply(anel2, arcosRubricas(t.chave, 'do tema ' + t.numero, t.rubricas, t.total, ORDEM)); anel3.push.apply(anel3, arcosIesTema(t)); });
      anel2.push.apply(anel2, arcosRubricas('cg', 'do Comitê Gestor', cgRubricas, totalComite, RUB_CG));
      anel3.push.apply(anel3, arcosIesCg());
      return {
        centro: { rotulo: 'Rede GAIA', valor: fmtCompacto(total), sub: anos[0] + ' a ' + anos[anos.length - 1], volta: false, cor: null,
          nome: 'Rede GAIA', descricao: 'Orçamento total da Rede: ' + fmtMoeda(total) + ', ' + anos[0] + ' a ' + anos[anos.length - 1] + '.' },
        aneis: [anel1, anel2, anel3],
        raiz: 'rede', pesos: [0.343, 0.579, 0.593, 0.793, 0.807, 0.9],
      };
    }
    /** Dá a cada arco o seu trecho de ângulo: o do pai, repartido pelos irmãos. */
    function distribuir(m) {
      const trechos = {};
      trechos[m.raiz] = { a0: INICIO, a1: INICIO + TAU };
      const cadeia = {};
      cadeia[m.raiz] = '|' + m.raiz + '|';
      m.aneis.forEach(function (anel) {
        const somas = {}, cursor = {};
        anel.forEach(function (a) { somas[a.pai] = (somas[a.pai] || 0) + Math.max(0, a.valor); });
        anel.forEach(function (a) {
          const pai = trechos[a.pai] || trechos[m.raiz];
          const inicio = cursor[a.pai] == null ? pai.a0 : cursor[a.pai];
          const largura = somas[a.pai] > 0 ? (pai.a1 - pai.a0) * Math.max(0, a.valor) / somas[a.pai] : 0;
          a.a0 = inicio; a.a1 = inicio + largura;
          a.parcela = somas[a.pai] > 0 ? Math.max(0, a.valor) / somas[a.pai] : 0;
          cursor[a.pai] = a.a1;
          trechos[a.chave] = { a0: a.a0, a1: a.a1 };
          a.cadeia = (cadeia[a.pai] || cadeia[m.raiz]) + a.chave + '|';
          cadeia[a.chave] = a.cadeia;
        });
      });
      return m;
    }
    /* ---------- O desenho ----------
       Desenhado na medida real da caixa (S px): os raios escalam, o texto não. */
    let atual = null;      // o modelo distribuído do modo atual
    let arcos = [];        // os arcos do modelo, numa lista só (data-i)
    function rotuloArco(a) {
      return a.nome + ': ' + fmtMoeda(a.valor) + ', ' + a.pct + '.'
        + (a.acao === 'aproximar' ? ' Aproxima.' : a.acao === 'ppg' ? ' Abre o orçamento do programa.' : '');
    }
    function textoArco(a, r0, r1, c, anel) {
      const esp = r1 - r0, rm = (r0 + r1) / 2, am = (a.a0 + a.a1) / 2;
      const comp = (a.a1 - a.a0) * rm;
      if (!a.rotulo || esp < 18) return '';
      const fino = esp < 30;
      const wRot = a.rotulo.length * (fino ? 6.8 : 7.6), pct = fmtPct(a.parcela * 100, a.parcela < 0.1 ? 1 : 0), wPct = pct.length * 6.2;
      const duas = !fino && comp >= Math.max(wRot, wPct) + 10;
      if (!duas && comp < wRot + 8) return '';
      const p = ponto(c, c, rm, am);
      const fill = a.cor ? ' fill="' + textoSobre(a.cor) + '"' : '';
      return '<text class="orc-arco-txt orc-txt-anel-' + anel + (a.cor ? '' : ' orc-txt-cg') + '"' + fill + ' x="' + f2(p[0]) + '" y="' + f2(p[1]) + '" text-anchor="middle" aria-hidden="true">'
        + '<tspan class="orc-arco-rot" x="' + f2(p[0]) + '" dy="' + (duas ? '-0.25em' : '0.35em') + '">' + esc(a.rotulo) + '</tspan>'
        + (duas ? '<tspan class="orc-arco-pct" x="' + f2(p[0]) + '" dy="1.15em">' + esc(pct) + '</tspan>' : '')
        + '</text>';
    }
    function svgAneis(m, S) {
      const c = S / 2, R = S / 2, p = m.pesos;
      const raios = [[p[0] * R, p[1] * R], [p[2] * R, p[3] * R], [p[4] * R, p[5] * R]];
      const hr = raios[0][0] - 5;
      const grande = hr >= 80;
      let s = '';
      // O centro: leitura fixa ou, no modo aproximado, o botão de voltar.
      const furo = 'M' + f2(c - hr) + ',' + f2(c) + ' a' + f2(hr) + ',' + f2(hr) + ' 0 1,0 ' + f2(hr * 2) + ',0 a' + f2(hr) + ',' + f2(hr) + ' 0 1,0 ' + f2(-hr * 2) + ',0 Z';
      if (m.centro.volta) {
        s += '<path class="orc-centro orc-centro-volta" role="button" tabindex="0" data-acao="voltar" d="' + furo + '" aria-label="' + esc(m.centro.descricao) + '"><title>' + esc(m.centro.descricao) + '</title></path>';
      } else {
        s += '<path class="orc-centro" d="' + furo + '" aria-hidden="true"></path>';
      }
      const fonteValor = Math.min(24, Math.floor(hr * 2 * 0.92 / (m.centro.valor.length * 0.58)));
      s += '<g class="orc-centro-txt" aria-hidden="true">'
        + '<text class="orc-centro-rot" x="' + c + '" y="' + f2(c - hr * 0.42) + '" text-anchor="middle" font-size="' + (grande ? 11 : 10) + '">' + esc(m.centro.rotulo) + '</text>'
        + '<text class="orc-centro-valor" x="' + c + '" y="' + f2(c + fonteValor * 0.36) + '" text-anchor="middle" font-size="' + fonteValor + '">' + esc(m.centro.valor) + '</text>'
        + '<text class="orc-centro-sub" x="' + c + '" y="' + f2(c + hr * 0.46) + '" text-anchor="middle" font-size="' + (grande ? 11.5 : 10) + '">' + esc(m.centro.sub) + '</text>'
        + (m.centro.volta ? '<text class="orc-centro-volta-txt" x="' + c + '" y="' + f2(c + hr * 0.72) + '" text-anchor="middle" font-size="10">voltar</text>' : '')
        + '</g>';
      let textos = '';
      arcos = [];
      m.aneis.forEach(function (anel, ia) {
        const r0 = raios[ia][0], r1 = raios[ia][1];
        anel.forEach(function (a) {
          if (a.a1 - a.a0 <= 0) return;
          const i = arcos.push(a) - 1;
          const classes = 'orc-arco orc-anel-' + (ia + 1) + (a.cor ? '' : ' orc-arco-cg') + (a.acao ? ' orc-arco-acao' : '') + (a.acao === 'ppg' ? ' orc-arco-ppg' : '');
          s += '<path class="' + classes + '" d="' + caminhoArco(c, c, r0, r1, a.a0, a.a1) + '"' + (a.cor ? ' fill="' + esc(a.cor) + '"' : '')
            + ' role="button" tabindex="0" data-i="' + i + '" data-chave="' + esc(a.chave) + '" data-cadeia="' + esc(a.cadeia) + '"'
            + (a.acao === 'ppg' ? ' aria-haspopup="dialog"' : '')
            + ' aria-label="' + esc(rotuloArco(a)) + '"><title>' + esc(rotuloArco(a)) + '</title></path>';
          textos += textoArco(a, r0, r1, c, ia + 1);
        });
      });
      const descricao = m.centro.nome + ', ' + m.centro.valor + '. Anel de dentro: ' + m.aneis[0].map(function (a) { return a.nome + ' ' + fmtCompacto(a.valor); }).join(', ')
        + '. Os anéis de fora repartem cada parte' + (modo.tipo === 'rede' ? ' por rubrica e por instituição.' : modo.tipo === 'tema' ? ' por instituição e por programa.' : ' por instituição e rubrica.');
      return '<svg class="orc-svg" viewBox="0 0 ' + S + ' ' + S + '" width="' + S + '" height="' + S + '" role="group" aria-label="' + esc(descricao) + '">' + s + textos + '</svg>';
    }

    /* ---------- A legenda viva e a legenda fixa ---------- */
    function vivaHtml(a) {
      const cor = a.cor ? 'background:' + esc(a.cor) : '';
      return '<div class="orc-viva-cab">' + '<span class="orc-sw' + (a.cor ? '' : ' orc-sw-cg') + '" style="' + cor + '" aria-hidden="true"></span>'
        + '<span class="orc-viva-tipo">' + esc(a.tipo) + '</span></div>'
        + '<p class="orc-viva-nome">' + esc(a.nome) + '</p>'
        + '<p class="orc-viva-valor">' + esc(fmtMoeda(a.valor)) + '</p>'
        + '<p class="orc-viva-pct">' + esc(a.pct) + '</p>'
        + (a.extra ? '<p class="orc-viva-extra">' + esc(a.extra) + '</p>' : '')
        + '<p class="orc-viva-dica">' + esc(a.acao === 'aproximar' ? 'Clique para aproximar.' : a.acao === 'ppg' ? 'Clique para abrir o orçamento do programa.' : a.dica || 'Clique para fixar esta leitura.') + '</p>';
    }
    function vivaPadrao() {
      if (modo.tipo === 'tema') {
        const t = modo.alvo;
        return { tipo: 'Tema ' + t.numero + ' aproximado', nome: t.nome, valor: t.total, cor: t.cor, pct: fmtPct(pc(t.total, total), 1) + ' da Rede · ' + periodo(t.valores),
          extra: plural(t.ppgs.length, 'programa', 'programas') + ' em ' + plural(t.porIes.length, 'instituição', 'instituições') + (t.bolsas ? ' · ' + plural(t.bolsas.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
          dica: 'Passe o mouse ou o foco num arco para ler. O anel de fora são os programas: clique para abrir o orçamento.' };
      }
      if (modo.tipo === 'cg') {
        return { tipo: 'Comitê Gestor aproximado', nome: 'Comitê Gestor', valor: totalComite, cor: null, pct: fmtPct(pc(totalComite, total), 1) + ' da Rede · ' + periodo(cgValores),
          extra: plural(insts.length, 'instituição', 'instituições') + (cg.bolsas ? ' · ' + plural(cg.bolsas.cotas, 'cota de bolsa', 'cotas de bolsa') + ', só da coordenadora' : ''),
          dica: 'Passe o mouse ou o foco num arco para ler: rubricas, instituições e a rubrica de cada uma.' };
      }
      return { tipo: 'Orçamento aprovado · ' + anos[0] + ' a ' + anos[anos.length - 1], nome: 'Toda a Rede', valor: total, cor: 'var(--uc-primary)',
        pct: plural(temas.length, 'tema', 'temas') + ' ' + fmtCompacto(totalTemas) + ' (' + fmtPct(pc(totalTemas, total), 1) + ') · Comitê Gestor ' + fmtCompacto(totalComite) + ' (' + fmtPct(pc(totalComite, total), 1) + ')',
        extra: plural(ppgs.length, 'programa', 'programas') + ' em ' + extenso(ies.length, 'instituição', 'instituições') + (bolsasRede ? ' · ' + plural(bolsasRede.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
        dica: 'Passe o mouse ou o foco num arco para ler; clique num tema ou no Comitê Gestor para aproximar.' };
    }
    function legendaHtml() {
      const grupoLeg = function (titulo, itens) {
        return '<div class="orc-leg-grupo"><span class="orc-leg-titulo">' + esc(titulo) + '</span><ul class="orc-leg-lista">' + itens.join('') + '</ul></div>';
      };
      const itemLeg = function (cor, texto, forma) { return '<li>' + swatch(cor, forma) + esc(texto) + '</li>'; };
      const rubs = (modo.tipo === 'cg' ? RUB_CG : ORDEM).filter(function (k) { return modo.tipo === 'cg' ? cgRubricas[k].total > 0 : modo.tipo === 'tema' ? modo.alvo.rubricas[k].total > 0 : true; });
      const legRub = grupoLeg('Anel do meio: rubricas', rubs.map(function (k) { return itemLeg(COR[k], NOME[k]); }));
      const legIes = function (titulo, lista) { return grupoLeg(titulo, lista.map(function (sg) { return itemLeg(corIes[sg], sg + (sg === coordenadora ? ' (coordenadora)' : ''), 'ponto'); })); };
      if (modo.tipo === 'rede') {
        return grupoLeg('Anel de dentro: destinos', temas.map(function (t) { return itemLeg(t.cor, t.numero + '. ' + t.nome); }).concat(['<li>' + swatch('var(--mapa-detalhe)') + 'Comitê Gestor</li>']))
          + legRub + legIes('Anel de fora: instituições', ies.map(function (i) { return i.sigla; }));
      }
      if (modo.tipo === 'tema') {
        return legRub.replace('Anel do meio: rubricas', 'Anel de dentro: rubricas') + legIes('Anel do meio: instituições', modo.alvo.porIes.map(function (o) { return o.sigla; }))
          + grupoLeg('Anel de fora: programas', ['<li>' + esc(plural(modo.alvo.ppgs.length, 'programa', 'programas')) + ', na cor da instituição; o arco é proporcional ao rateio e abre o orçamento do programa.</li>']);
      }
      return legRub.replace('Anel do meio: rubricas', 'Anel de dentro: rubricas') + legIes('Anel do meio: instituições', insts.map(function (i) { return i.sigla; }))
        + grupoLeg('Anel de fora: rubrica de cada instituição', ['<li>' + 'Missões e ações nas ' + esc(extenso(insts.length, 'instituição', 'instituições')) + '; bolsas só na coordenadora.</li>']);
    }
    /* ---------- A leitura ao lado: tabela (Rede) ou a ficha do destino aproximado ---------- */
    function chip(cor, texto) { return '<span class="orc-chip">' + (cor ? swatch(cor) : '') + esc(texto) + '</span>'; }
    function botaoPpg(p, sg) {
      const idx = ppgs.indexOf(p);
      const nc = corNota(p.nota);
      const selo = '<span class="orc-nota" style="background:' + nc.bg + ';color:' + nc.text + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
      const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg + '. Abre o orçamento do programa.';
      return p.orcamento && idx >= 0
        ? '<button type="button" class="orc-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
        : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>';
    }
    function tabelaLeitura() {
      const linhas = temas.map(function (t) {
        return { chave: t.chave, cor: t.cor, nome: t.numero + '. ' + t.nome, total: t.total, periodo: periodo(t.valores) };
      }).concat([{ chave: 'cg', cor: null, nome: 'Comitê Gestor', total: totalComite, periodo: periodo(cgValores) }]);
      return '<p class="orc-rotulo">Para quem vai</p>'
        + '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">Orçamento da Rede por destino, em reais</caption>'
        + '<thead><tr><th scope="col">Destino</th><th scope="col" class="orc-num">Valor</th><th scope="col" class="orc-num">Parcela</th><th scope="col">Exercícios</th></tr></thead><tbody>'
        + linhas.map(function (l) {
          return '<tr><th scope="row"><button type="button" class="orc-aprox" data-alvo="' + esc(l.chave) + '" aria-label="' + esc(l.nome + '. Aproximar nos anéis.') + '">'
            + swatch(l.cor || 'var(--mapa-detalhe)') + '<span class="orc-aprox-nome">' + esc(l.nome) + '</span><span class="orc-aprox-dica">aproximar</span></button></th>'
            + '<td class="orc-num">' + esc(fmtMoeda(l.total)) + '</td><td class="orc-num">' + esc(fmtPct(pc(l.total, total), 1)) + '</td><td>' + esc(l.periodo) + '</td></tr>';
        }).join('')
        + '<tr class="orc-total"><th scope="row">Total da Rede</th><td class="orc-num">' + esc(fmtMoeda(total)) + '</td><td class="orc-num">100%</td><td>' + esc(anos[0] + ' a ' + anos[anos.length - 1]) + '</td></tr>'
        + '</tbody></table></div>';
    }
    function rubricasRedeHtml() {
      const maior = Math.max.apply(null, rubricasRede.map(function (x) { return x.total; }).concat([1]));
      return '<p class="orc-rotulo">Em que rubrica, toda a Rede</p>'
        + '<ul class="orc-rubricas">' + rubricasRede.map(function (x) {
          return '<li><span class="orc-rub-nome">' + swatch(x.cor) + esc(x.nome) + '</span>'
            + '<span class="orc-trilho" aria-hidden="true"><span class="orc-fill" style="width:' + pc(x.total, maior).toFixed(1) + '%;background:' + esc(x.cor) + '"></span></span>'
            + '<span class="orc-rub-val">' + esc(fmtCompacto(x.total)) + '</span><span class="orc-rub-pct">' + esc(fmtPct(pc(x.total, total), 1)) + '</span></li>';
        }).join('') + '</ul>';
    }
    function fichaBolsas(g) {
      if (!g) return '';
      return '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas') + ', ' + fmtCompacto(g.valor))
        + ((g.modalidades || []).length ? ': ' + g.modalidades.map(function (m) { return m.nome + ' ' + m.cotas; }).join(', ') : '')
        + ((g.destinos || []).length ? ' (' + g.destinos.map(function (d) { return d.cotas + ' ' + d.nome.toLowerCase(); }).join(', ') + ')' : '') + '</dd></div>';
    }
    function painelTema(t) {
      return '<div class="orc-painel">'
        + '<h3 class="orc-painel-titulo"><span class="orc-sw orc-sw-grande" style="background:' + esc(t.cor) + '" aria-hidden="true"></span>Ficha do tema ' + esc(t.numero) + '</h3>'
        + '<dl class="orc-ficha">'
        + (t.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(t.coordenador) + '</dd></div>' : '')
        + '<div><dt>Rubricas</dt><dd>' + ORDEM.filter(function (k) { return t.rubricas[k].total > 0; }).map(function (k) { return chip(COR[k], CURTO[k] + ' ' + fmtCompacto(t.rubricas[k].total)); }).join('') + '</dd></div>'
        + '<div><dt>Por exercício</dt><dd>' + anos.map(function (a, j) { return num(t.valores[j]) ? chip(null, a + ' ' + fmtCompacto(t.valores[j])) : ''; }).join('') + '</dd></div>'
        + fichaBolsas(t.bolsas)
        + '</dl>'
        + '<p class="orc-rotulo">' + esc(plural(t.ppgs.length, 'programa', 'programas') + ' em ' + plural(t.porIes.length, 'instituição', 'instituições')) + '</p>'
        + '<div class="orc-ies-grade">' + t.porIes.map(function (o) {
          return '<div class="orc-ies"><div class="orc-ies-cab">' + swatch(corIes[o.sigla], 'ponto') + '<b>' + esc(o.sigla) + '</b>'
            + (o.sigla === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(o.ppgs.length, 'PPG', 'PPGs') + ' · ' + fmtCompacto(o.total)) + '</span></div>'
            + '<ul class="orc-ppgs">' + o.ppgs.map(function (p) { return '<li>' + botaoPpg(p, o.sigla) + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</div>'
        + '<p class="orc-leitura-nota">Orçamento por programa: rateio estimado; o teto que vale é o do tema.</p>'
        + '</div>';
    }
    function painelCg() {
      return '<div class="orc-painel">'
        + '<h3 class="orc-painel-titulo"><span class="orc-sw orc-sw-grande orc-sw-cg" aria-hidden="true"></span>Ficha do Comitê Gestor</h3>'
        + '<dl class="orc-ficha">'
        + '<div><dt>Rubricas</dt><dd>' + RUB_CG.filter(function (k) { return cgRubricas[k].total > 0; }).map(function (k) { return chip(COR[k], CURTO[k] + ' ' + fmtCompacto(cgRubricas[k].total)); }).join('') + '</dd></div>'
        + '<div><dt>Por exercício</dt><dd>' + anos.map(function (a, j) { return num(cgValores[j]) ? chip(null, a + ' ' + fmtCompacto(cgValores[j])) : ''; }).join('') + '</dd></div>'
        + fichaBolsas(cg.bolsas)
        + '</dl>'
        + '<p class="orc-rotulo">' + esc(extenso(insts.length, 'instituição', 'instituições')) + '</p>'
        + '<ul class="orc-cg-lista">' + insts.map(function (i) {
          return '<li>' + swatch(corIes[i.sigla], 'ponto') + '<b>' + esc(i.sigla) + '</b><i>' + esc(i.papel) + '</i>'
            + '<span class="orc-num">' + esc(fmtMoeda(i.total)) + '</span><span class="orc-cg-pct">' + esc(fmtPct(pc(i.total, totalComite), 1)) + '</span></li>';
        }).join('') + '</ul>'
        + '<p class="orc-leitura-nota">Missões de trabalho e ações institucionais nas ' + esc(extenso(insts.length, 'instituição', 'instituições')) + '; as bolsas, só da coordenadora. As rubricas por exercício estão na lista do Comitê Gestor, abaixo.</p>'
        + '</div>';
    }

    /* ---------- Abaixo: os exercícios em cinco colunas e o Comitê Gestor por instituição ---------- */
    function exerciciosHtml() {
      return '<section class="orc-bloco" aria-labelledby="orc-ex-tit">'
        + '<h3 class="orc-bloco-titulo" id="orc-ex-tit">Quando: exercício a exercício</h3>'
        + '<p class="orc-sub">A soma dos temas e do Comitê Gestor em cada exercício; a barra é proporcional ao maior ano'
        + (soComite.length ? '. Em ' + esc(soComite.join(' e ')) + ' só o Comitê Gestor tem valor; os temas entram em ' + esc(anoTemas) + '.' : '.') + '</p>'
        + '<ol class="orc-anos">' + porAno.map(function (a, j) {
          const desc = a.ano + ': ' + fmtMoeda(a.total) + ' (' + a.partes.filter(function (p) { return p.valor > 0; }).map(function (p) { return p.nome + ' ' + fmtCompacto(p.valor); }).join(', ') + ')';
          return '<li class="orc-ano' + (j === iMax ? ' orc-ano-max' : '') + '">'
            + '<span class="orc-ano-num">' + esc(a.ano) + (j === iMax ? '<small>maior</small>' : '') + '</span>'
            + '<span class="orc-ano-val">' + esc(fmtCompacto(a.total)) + '</span>'
            + '<span class="orc-ano-pct">' + esc(fmtPct(pc(a.total, total), 1)) + ' do total</span>'
            + '<span class="orc-faixa" role="img" aria-label="' + esc(desc) + '" style="width:' + pc(a.total, maxAno).toFixed(1) + '%">'
            + a.partes.filter(function (p) { return p.valor > 0; }).map(function (p) {
              return '<span class="orc-faixa-seg' + (p.cor ? '' : ' orc-seg-cg') + '" style="flex-basis:' + pc(p.valor, a.total).toFixed(2) + '%' + (p.cor ? ';background:' + esc(p.cor) : '') + '"></span>';
            }).join('') + '</span>'
            + '<span class="orc-ano-leg">' + (a.temas > 0 ? 'Temas ' + esc(fmtCompacto(a.temas)) + ' · ' : '') + 'Comitê ' + esc(fmtCompacto(a.cg)) + '</span>'
            + '</li>';
        }).join('') + '</ol>'
        + '<ul class="orc-legenda-linha" aria-label="Legenda dos destinos">' + temas.map(function (t) { return '<li>' + swatch(t.cor) + esc(t.numero + '. ' + t.nome) + '</li>'; }).join('')
        + '<li>' + swatch('var(--mapa-detalhe)') + 'Comitê Gestor</li></ul>'
        + '<details class="orc-detalhes"><summary>Ver a tabela por exercício e rubrica</summary>'
        + '<div class="orc-rolagem"><table class="orc-tabela orc-tabela-anos"><caption class="orc-sr">Orçamento da Rede por exercício e rubrica, em reais</caption>'
        + '<thead><tr><th scope="col">Exercício</th>' + ORDEM.map(function (k) { return '<th scope="col" class="orc-num">' + swatch(COR[k]) + esc(CURTO[k]) + '</th>'; }).join('') + '<th scope="col" class="orc-num">Total</th></tr></thead><tbody>'
        + porAno.map(function (a) {
          return '<tr><th scope="row">' + esc(a.ano) + '</th>' + ORDEM.map(function (k) { return '<td class="orc-num">' + esc(fmtMoeda(a.rubricas[k])) + '</td>'; }).join('') + '<td class="orc-num">' + esc(fmtMoeda(a.total)) + '</td></tr>';
        }).join('')
        + '<tr class="orc-total"><th scope="row">Total</th>' + rubricasRede.map(function (x) { return '<td class="orc-num">' + esc(fmtMoeda(x.total)) + '</td>'; }).join('') + '<td class="orc-num">' + esc(fmtMoeda(total)) + '</td></tr>'
        + '</tbody></table></div></details>'
        + '</section>';
    }
    function comiteHtml() {
      const maxInst = Math.max.apply(null, insts.map(function (i) { return i.total; }).concat([1]));
      const presentes = RUB_CG.filter(function (k) { return cgRubricas[k].total > 0; });
      const custeio = periodo(cgRubricas.missoes_trabalho.valores), bolsas = periodo(cgRubricas.bolsas.valores);
      return '<section class="orc-bloco" aria-labelledby="orc-cg-tit">'
        + '<h3 class="orc-bloco-titulo" id="orc-cg-tit">Quem executa no Comitê Gestor</h3>'
        + '<p class="orc-sub">' + esc(fmtMoeda(totalComite)) + ' em missões de trabalho e ações institucionais nas ' + esc(extenso(insts.length, 'instituição', 'instituições'))
        + (custeio ? ' (' + esc(custeio) + ')' : '') + ', e as bolsas, só da coordenadora' + (bolsas ? ' (' + esc(bolsas) + ')' : '') + '. Abra uma instituição para ver os valores por exercício.</p>'
        + '<ul class="orc-legenda-linha" aria-label="Legenda das rubricas">' + presentes.map(function (k) { return '<li>' + swatch(COR[k]) + esc(NOME[k]) + '</li>'; }).join('') + '</ul>'
        + '<ol class="orc-insts">' + insts.map(function (i, idx) {
          const desc = i.sigla + ': ' + presentes.filter(function (k) { return i.rubricas[k].total > 0; }).map(function (k) { return CURTO[k] + ' ' + fmtCompacto(i.rubricas[k].total); }).join(', ');
          const minhas = presentes.filter(function (k) { return i.rubricas[k].total > 0; });
          return '<li class="orc-inst">'
            + '<div class="orc-inst-linha">' + swatch(corIes[i.sigla], 'ponto')
            + '<span class="orc-inst-nome"><b>' + esc(i.sigla) + '</b>' + (i.papel === 'coordenadora' ? '<i>coordenadora</i>' : '') + '</span>'
            + '<span class="orc-pilha" role="img" aria-label="' + esc(desc) + '" style="width:' + pc(i.total, maxInst).toFixed(1) + '%">'
            + minhas.map(function (k) { return '<span class="orc-faixa-seg" style="flex-basis:' + pc(i.rubricas[k].total, i.total).toFixed(2) + '%;background:' + esc(COR[k]) + '"></span>'; }).join('') + '</span>'
            + '<span class="orc-inst-val">' + esc(fmtCompacto(i.total)) + '<small>' + esc(fmtPct(pc(i.total, totalComite), 1)) + ' do Comitê</small></span>'
            + '</div>'
            + '<div class="orc-inst-chips">' + minhas.map(function (k) { return chip(COR[k], CURTO[k] + ' ' + fmtCompacto(i.rubricas[k].total)); }).join('') + '</div>'
            + '<details class="orc-detalhes"><summary>Por exercício</summary>'
            + '<div class="orc-rolagem"><table class="orc-tabela orc-tabela-anos"><caption class="orc-sr">' + esc(i.sigla + ': rubricas do Comitê Gestor por exercício, em reais') + '</caption>'
            + '<thead><tr><th scope="col">Exercício</th>' + minhas.map(function (k) { return '<th scope="col" class="orc-num">' + esc(CURTO[k]) + '</th>'; }).join('') + '<th scope="col" class="orc-num">Total</th></tr></thead><tbody>'
            + anos.map(function (a, j) {
              return '<tr><th scope="row">' + esc(a) + '</th>' + minhas.map(function (k) { return '<td class="orc-num">' + esc(fmtMoeda(i.rubricas[k].valores[j])) + '</td>'; }).join('') + '<td class="orc-num">' + esc(fmtMoeda(i.valores[j])) + '</td></tr>';
            }).join('')
            + '<tr class="orc-total"><th scope="row">Total</th>' + minhas.map(function (k) { return '<td class="orc-num">' + esc(fmtMoeda(i.rubricas[k].total)) + '</td>'; }).join('') + '<td class="orc-num">' + esc(fmtMoeda(i.total)) + '</td></tr>'
            + '</tbody></table></div></details>'
            + '</li>';
        }).join('') + '</ol>'
        + '</section>';
    }
    /* ---------- Monta e liga ---------- */
    raiz.innerHTML = '<header class="orc-cab">'
      + '<p class="orc-rotulo">Orçamento da Rede</p>'
      + '<h2 class="orc-cab-titulo">' + esc(fmtCompacto(total)) + ' aprovados para ' + esc(anos[0] + ' a ' + anos[anos.length - 1]) + '</h2>'
      + '<p class="orc-cab-sub">Três anéis em volta do total: para quem vai (os ' + esc(extenso(temas.length, 'tema', 'temas')) + ' de pesquisa e o Comitê Gestor), em que rubrica, e por quais instituições. '
      + 'Passe o mouse ou o foco num arco para ler; clique num tema ou no Comitê Gestor para aproximar.</p>'
      + '</header>'
      + '<div class="orc-palco">'
      + '<div class="orc-radial-caixa"><div class="orc-trilha"></div><div class="orc-svg-caixa"></div><div class="orc-legenda"></div></div>'
      + '<aside class="orc-lateral" aria-label="Leitura dos anéis"><div class="orc-viva"></div><div class="orc-leitura"></div></aside>'
      + '</div>'
      + exerciciosHtml() + comiteHtml()
      + '<p class="orc-fonte">Fonte: proposta aprovada da Rede no Edital CAPES-Global.edu, em reais: os temas somados ao Comitê Gestor.'
      + (fonteRateio ? ' Orçamento por programa: ' + esc(fonteRateio) + '.' : '') + (notaRateio ? ' ' + esc(notaRateio) : '') + '</p>';

    const trilha = raiz.querySelector('.orc-trilha');
    const svgCaixa = raiz.querySelector('.orc-svg-caixa');
    const legenda = raiz.querySelector('.orc-legenda');
    const viva = raiz.querySelector('.orc-viva');
    const leitura = raiz.querySelector('.orc-leitura');
    let fixado = null;       // a leitura fixada por clique, ou null (a padrão)
    let tamanhoAtual = 0;

    function tamanho() {
      const w = Math.floor(svgCaixa.clientWidth || 0) || 560;
      return Math.max(280, Math.min(560, w));
    }
    /** `surgir` só na troca de modo: o redesenho por largura não pisca. */
    function desenharSvg(surgir) {
      tamanhoAtual = tamanho();
      svgCaixa.innerHTML = svgAneis(atual, tamanhoAtual);
      if (surgir) { const s = svgCaixa.querySelector('svg'); if (s) s.classList.add('orc-surgir'); }
    }
    function mostrarViva(a) { viva.innerHTML = vivaHtml(a || fixado || vivaPadrao()); }
    function arcoDe(elemento) {
      const p = elemento && elemento.closest ? elemento.closest('.orc-arco') : null;
      return p ? { el: p, a: arcos[Number(p.getAttribute('data-i'))] } : null;
    }
    function acender(el, a) {
      const svg = svgCaixa.querySelector('svg');
      if (!svg) return;
      svg.classList.add('orc-com-foco');
      const minha = a.cadeia, chave = '|' + a.chave + '|';
      svg.querySelectorAll('.orc-arco').forEach(function (p) {
        const cadeia = p.getAttribute('data-cadeia') || '';
        const aceso = cadeia.indexOf(chave) >= 0 || minha.indexOf('|' + p.getAttribute('data-chave') + '|') >= 0;
        p.classList.toggle('orc-aceso', aceso);
      });
      mostrarViva(a);
    }
    function apagar() {
      const svg = svgCaixa.querySelector('svg');
      if (!svg) return;
      // Se um arco segue focado pelo teclado, a leitura dele fica.
      const foco = arcoDe(document.activeElement);
      if (foco && svg.contains(foco.el)) { acender(foco.el, foco.a); return; }
      svg.classList.remove('orc-com-foco');
      svg.querySelectorAll('.orc-aceso').forEach(function (p) { p.classList.remove('orc-aceso'); });
      mostrarViva(null);
    }
    function render(chaveFoco) {
      atual = distribuir(modelo());
      fixado = null;
      if (modo.tipo === 'rede') {
        trilha.innerHTML = '<span class="orc-trilha-atual">Rede GAIA</span><span class="orc-trilha-dica">Clique num tema ou no Comitê Gestor para aproximar</span>';
      } else {
        const nome = modo.tipo === 'tema' ? 'Tema ' + modo.alvo.numero + ' · ' + modo.alvo.nome : 'Comitê Gestor';
        trilha.innerHTML = '<button type="button" class="orc-voltar" data-acao="voltar">'
          + '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
          + 'Voltar à Rede</button><span class="orc-trilha-sep" aria-hidden="true">/</span><span class="orc-trilha-atual">' + esc(nome) + '</span>';
      }
      desenharSvg(true);
      legenda.innerHTML = legendaHtml();
      mostrarViva(null);
      leitura.innerHTML = modo.tipo === 'rede' ? tabelaLeitura() + rubricasRedeHtml() : modo.tipo === 'tema' ? painelTema(modo.alvo) : painelCg();
      ligarLeitura();
      if (chaveFoco) {
        const alvo = svgCaixa.querySelector('.orc-arco[data-chave="' + chaveFoco.replace(/"/g, '') + '"]');
        if (alvo) { alvo.focus(); return; }
      }
      if (modo.tipo !== 'rede') { const v = trilha.querySelector('.orc-voltar'); if (v) v.focus(); }
    }
    function aproximar(chave) {
      if (chave === 'cg') { modo.tipo = 'cg'; modo.alvo = null; }
      else {
        const t = temas.find(function (x) { return x.chave === chave; });
        if (!t) return;
        modo.tipo = 'tema'; modo.alvo = t;
      }
      render(null);
      raiz.querySelector('.orc-palco').scrollIntoView({ block: 'nearest' });
    }
    function voltar() {
      const chave = modo.tipo === 'tema' && modo.alvo ? modo.alvo.chave : 'cg';
      modo.tipo = 'rede'; modo.alvo = null;
      render(chave);
    }
    function agir(a, el) {
      if (a.acao === 'aproximar') { aproximar(a.chave); return; }
      if (a.acao === 'ppg') { const p = ppgs[a.ppg]; if (p) api.abrirPopupPpg(r, p, el); return; }
      fixado = (fixado && fixado.chave === a.chave) ? null : a;
      mostrarViva(a);
    }
    function ligarLeitura() {
      leitura.querySelectorAll('.orc-aprox[data-alvo]').forEach(function (b) {
        b.addEventListener('click', function () { aproximar(b.getAttribute('data-alvo')); });
      });
      leitura.querySelectorAll('.orc-ppg-btn[data-ppg]').forEach(function (b) {
        b.addEventListener('click', function () {
          const p = ppgs[Number(b.getAttribute('data-ppg'))];
          if (p) api.abrirPopupPpg(r, p, b);
        });
      });
    }

    // Os anéis: passar, focar, clicar e teclar, tudo delegado na caixa do SVG.
    svgCaixa.addEventListener('mouseover', function (e) { const h = arcoDe(e.target); if (h) acender(h.el, h.a); });
    svgCaixa.addEventListener('mouseout', function (e) { if (arcoDe(e.target)) apagar(); });
    svgCaixa.addEventListener('focusin', function (e) { const h = arcoDe(e.target); if (h) acender(h.el, h.a); });
    svgCaixa.addEventListener('focusout', function (e) { if (arcoDe(e.target)) setTimeout(apagar, 0); });
    svgCaixa.addEventListener('click', function (e) {
      const h = arcoDe(e.target);
      if (h) { agir(h.a, h.el); return; }
      const centro = e.target.closest ? e.target.closest('[data-acao="voltar"]') : null;
      if (centro) voltar();
    });
    svgCaixa.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const alvo = e.target.closest ? e.target.closest('[role="button"]') : null;
      if (!alvo) return;
      e.preventDefault();
      // Um <path> não tem .click(): o clique é despachado como evento.
      alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    trilha.addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('[data-acao="voltar"]') : null;
      if (b) voltar();
    });
    render(null);
    // Redesenha na medida real da caixa quando ela muda (o texto não escala).
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(function () { if (tamanho() !== tamanhoAtual) desenharSvg(); }).observe(svgCaixa);
    } else {
      window.addEventListener('resize', function () { if (tamanho() !== tamanhoAtual) desenharSvg(); });
    }
  };
})();
