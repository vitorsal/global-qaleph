/* orcamento-final.js: a versão FINAL da visualização do orçamento na abertura
   pública da rede (prévia local, 05/10/2026; revisão de 06/10/2026), montada
   sobre a recomendação dos juízes: o esqueleto da proposta D (quatro cartões
   no idioma dos painéis, api.painel) com duas peças enxertadas, o gráfico de
   áreas empilhadas da E no cartão "Quando?" e a fileira de fatos da G sob o
   número grande do cartão "Quanto a Rede tem?". O número grande segue a
   tipografia do herói da A.
     1. Quanto a Rede tem?            herói, quatro fatos, faixa por rubrica
     2. Para quem vai?                temas e Comitê Gestor, com os PPGs
     3. Quando?                       áreas empilhadas por exercício e o acumulado
     4. Quem executa no Comitê?       barras por instituição, tabela por exercício
   O DOM segue a ordem das perguntas (1, 2, 3, 4) em toda largura. Abaixo de
   1500px os quatro cartões empilham numa coluna só (a de 900px dos painéis
   acima, de 900 a 1499px); a partir de 1500px, duas colunas independentes:
   1 e 2 à esquerda, 3 e 4 à direita.

   Os temas usam uma RAMPA da cor da rede (r.cor_primaria): um tom por tema
   em OKLCH, na matiz da rede; o Comitê Gestor é cinza. A rampa sai das
   travas do validador do skill dataviz (ordinal: luminosidade monotônica,
   passo visível, extremo junto ao papel a 2:1 dele, matiz única; vizinhos a
   ΔE 15 ou mais) e o número de cada selo lê 4,5:1 sobre o tom, para
   qualquer cor de rede. Só na GAIA (#2E7D32) vale também que a rampa deixa
   de fora a própria cor da rede (lá ela é ainda a rubrica Missões e o
   acento da página) e o acento do tema escuro: com outra cor, um tom pode
   cair perto dela. As rubricas e as instituições seguem as cores já usadas
   na página. Percentuais inteiros por
   arredondamento comum, sem forçar a soma a 100; o mesmo fato tem o mesmo
   número em todo cartão. Tudo vem de `publico/resumo` (r); nada é lido de
   coleção. Gráficos em SVG e CSS, sem biblioteca. Registrada em
   window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento.final; entra por
   ?orcamento=final. Em produção nada disto é carregado. */
(function () {
  'use strict';
  window.CGT_ABERTURA_VARIANTES_EXTRA = window.CGT_ABERTURA_VARIANTES_EXTRA || {};
  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento = window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento || {};

  /** As rubricas conhecidas, na ordem do relatório (custeio antes das bolsas).
      Uma rubrica fora desta lista entra no fim, com o nome que vier no dado. */
  const ORDEM_BASE = ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'];
  const NOME = {
    missoes_trabalho: 'Missões de trabalho',
    acoes_institucionais: 'Ações institucionais',
    manutencao_projetos: 'Manutenção de projetos',
    bolsas: 'Bolsas',
  };
  const CURTO = { missoes_trabalho: 'Missões', acoes_institucionais: 'Ações', manutencao_projetos: 'Manutenção', bolsas: 'Bolsas' };
  const CHEVRON = '<svg class="orc-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">'
    + '<path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  const DICA_ROLAGEM = '<p class="orc-rolagem-dica" hidden>Deslize a tabela para os lados para ver todas as colunas.</p>';
  /** O tamanho de todo texto do SVG (nenhum texto da seção fica abaixo de 12px). */
  const FS = 12;

  function icone(nome) { return '<i class="fi ' + nome + '" aria-hidden="true"></i>'; }

  /** "quatro temas", "seis instituições": a quantidade por extenso até dez. */
  const EXTENSO_M = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const EXTENSO_F = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  function extenso(n, um, muitos, feminino) {
    const q = Math.round(Number(n)) || 0;
    const tabela = feminino ? EXTENSO_F : EXTENSO_M;
    return (q >= 0 && q <= 10 ? tabela[q] : q.toLocaleString('pt-BR')) + ' ' + (q === 1 ? um : muitos);
  }
  /** "a, b e c" */
  function listar(itens) { return itens.join(', ').replace(/, ([^,]*)$/, ' e $1'); }
  /** "No Brasil" vira "no Brasil": só a inicial baixa, para entrar no meio da frase. */
  function minuscula(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }

  /* ---------- Cor ---------- */
  function hexValido(hex) { return /^#?[0-9a-f]{6}$/i.test(String(hex || '').trim()); }
  function rgbDe(hex) {
    const n = parseInt(String(hex).trim().replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hexDe(rgb) {
    return '#' + rgb.map(function (c) { return Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0'); }).join('');
  }
  /** Luminância relativa (sRGB). */
  function luminancia(hex) {
    const c = rgbDe(hex).map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  /** A tinta do texto sobre um fundo: branco quando ele contrasta 4,5:1;
      senão o quase-preto da página; e, se nem ele chega a 4,5:1 (fundo de
      luminância média), o preto, que então sempre chega. */
  function tinta(hex) {
    if (!hexValido(hex)) return '#1a1a1a';
    const y = luminancia(hex);
    if (1.05 / (y + 0.05) >= 4.5) return '#ffffff';
    return (y + 0.05) / (luminancia('#1a1a1a') + 0.05) >= 4.5 ? '#1a1a1a' : '#000000';
  }
  /** Contraste WCAG entre duas cores. */
  function contraste(x, y) { const a = luminancia(x) + 0.05, b = luminancia(y) + 0.05; return Math.max(a, b) / Math.min(a, b); }
  /* OKLab e OKLCH (Björn Ottosson): as mesmas contas do validador do skill
     dataviz, para a rampa sair na mesma escala em que foi conferida. */
  function linDe(c) { c = c / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function sDe(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function oklchDe(hex) {
    const v = rgbDe(hex).map(linDe);
    const l = Math.cbrt(0.4122214708 * v[0] + 0.5363325363 * v[1] + 0.0514459929 * v[2]);
    const m = Math.cbrt(0.2119034982 * v[0] + 0.6806995451 * v[1] + 0.1073969566 * v[2]);
    const s = Math.cbrt(0.0883024619 * v[0] + 0.2817188376 * v[1] + 0.6299787005 * v[2]);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return { L: L, C: Math.sqrt(a * a + b * b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
  }
  function linDeOklch(L, C, h) {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function noGamut(v) { return v.every(function (c) { return c >= -1e-4 && c <= 1 + 1e-4; }); }
  /** Um tom OKLCH em hex; fora do sRGB, o croma cede até caber. */
  function hexDeOklch(L, C, h) {
    let v = linDeOklch(L, C, h);
    if (!noGamut(v)) {
      let lo = 0, hi = C;
      for (let k = 0; k < 30; k++) { const meio = (lo + hi) / 2; if (noGamut(linDeOklch(L, meio, h))) lo = meio; else hi = meio; }
      v = linDeOklch(L, lo, h);
    }
    return hexDe(v.map(function (c) { return sDe(Math.max(0, Math.min(1, c))) * 255; }));
  }
  /* A rampa dos temas, do tema 1 ao 4: [luminosidade, croma, desvio da matiz
     da rede em graus]. No papel claro, do escuro ao claro; no escuro, do claro
     ao escuro (o tema 1 continua o mais visível). As âncoras foram afinadas
     para a GAIA: contornam a cor dela (L 0,52 no verde #2E7D32) e o acento do
     escuro (L 0,76, a cor a 50% com branco) e dão #003614 #27633c #3f9464
     #4fc76a e #cbf2be #7ad471 #579f5f #1c5f31, a ΔE 8,5 ou mais da cor da
     rede e 9,6 ou mais do acento escuro. Essa distância só foi conferida
     para a GAIA: com outra cor, um tom pode cair perto dela (com #0097A7, o
     tema 3 claro fica a ΔE 2,8), e a rubrica Missões é #2E7D32 em qualquer
     rede (abertura.js). Para qualquer cor valem as travas de rampa()
     (vizinhos a ΔE 15 ou mais, o piso de visão normal do validador; o tom
     junto ao papel a 2:1 dele) e a tinta do selo de tinta() (4,5:1):
     conferido com o validador para 22 cores de rede nos dois temas, e a
     GAIA sai igual às âncoras. */
  const RAMPA_CLARO = [[0.29, 0.08, 6], [0.45, 0.09, 8], [0.60, 0.11, 12], [0.74, 0.17, 4]];
  const RAMPA_ESCURO = [[0.92, 0.08, -6], [0.79, 0.16, -2], [0.64, 0.12, 2], [0.43, 0.10, 6]];
  /** O papel dos dois temas (--color-bg de style-global.css). */
  const PAPEL_CLARO = '#fafafa', PAPEL_ESCURO = '#1e1e1e';
  /** Distância OKLab x100 entre duas cores, como o validador a mede. */
  function dE(x, y) {
    const p = oklchDe(x), q = oklchDe(y), g = Math.PI / 180;
    return 100 * Math.hypot(p.L - q.L, p.C * Math.cos(p.h * g) - q.C * Math.cos(q.h * g), p.C * Math.sin(p.h * g) - q.C * Math.sin(q.h * g));
  }
  /** n tons na matiz da rede pelas âncoras da spec (com n = 4, as próprias
      âncoras; com mais, pontos entre elas, nunca uma cor repetida). As
      travas mexem só na luminosidade, meio centésimo por volta, até os
      vizinhos ficarem a ΔE 15 ou mais e o último tom (o junto ao papel) a
      2:1 do papel. Com mais de quatro tons o piso de ΔE 15 não cabe na faixa
      de luminosidade, e fica só a trava do papel. */
  function rampa(base, spec, papel, n) {
    const o = oklchDe(base);
    const neutra = o.C < 0.02; // cor da rede cinza: rampa cinza, sem matiz inventada
    const qtd = Math.max(1, n || spec.length);
    const ancoras = qtd === spec.length ? spec : Array.from({ length: qtd }, function (_, k) {
      const pos = qtd > 1 ? k * (spec.length - 1) / (qtd - 1) : 0;
      const a = Math.min(Math.floor(pos), spec.length - 2), f = pos - a;
      return spec[a].map(function (v, j) { return v + (spec[a + 1][j] - v) * f; });
    });
    const Ls = ancoras.map(function (p) { return p[0]; });
    function tons() {
      return ancoras.map(function (p, i) { return hexDeOklch(Math.max(0.05, Math.min(0.98, Ls[i])), neutra ? 0 : p[1], o.h + p[2]); });
    }
    const ult = qtd - 1, comPiso = qtd <= spec.length;
    let t = tons();
    for (let volta = 0; volta < 40; volta++) {
      let mexeu = false;
      for (let i = 0; comPiso && i < ult; i++) {
        if (dE(t[i], t[i + 1]) < 15) {
          const claro = Ls[i] > Ls[i + 1] ? i : i + 1;
          Ls[claro] += 0.005;
          Ls[claro === i ? i + 1 : i] -= 0.005;
          mexeu = true;
        }
      }
      if (contraste(t[ult], papel) < 2) { Ls[ult] += luminancia(papel) > 0.5 ? -0.005 : 0.005; mexeu = true; }
      if (!mexeu) return t;
      t = tons();
    }
    console.warn('[orçamento] a rampa de ' + base + ' ficou fora das travas do validador (ΔE 15 entre vizinhos, 2:1 do papel).');
    return t;
  }

  /** O nome do tema encurtado para rótulo: "Equidade", "Ciência e Inovação"; mais curto ainda quando se pede. */
  function nomeCurto(nome, maisCurto) {
    let s = String(nome || '').split(',')[0].split(' para ')[0].trim();
    if (s.length > 22) s = s.split(' e ')[0].trim();
    if (maisCurto && s.length > 16) s = s.split(' e ')[0].split(' ')[0].trim();
    return s;
  }
  /** Passo "redondo" das linhas de grade: 1, 2, 2,5 ou 5 vezes uma potência de dez. */
  function passoRedondo(max, alvo) {
    const bruto = Math.max(1, max / Math.max(1, alvo));
    const pot = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10));
    const f = bruto / pot;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
  }

  window.CGT_ABERTURA_VARIANTES_EXTRA.orcamento['final'] = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA || {};
    r = r || {};

    // Uma montagem por raiz: se a função rodar de novo na mesma raiz, a
    // anterior perde os ouvintes (o AbortController guardado nela) e o
    // observador de tamanho, e nada responde em dobro.
    const antes = raiz._orcFinal;
    if (antes) {
      if (antes.controle) antes.controle.abort();
      if (antes.observador) antes.observador.disconnect();
    }
    const controle = new AbortController();
    const ligacao = { controle: controle, observador: null };
    raiz._orcFinal = ligacao;
    const comSinal = { signal: controle.signal };
    raiz.classList.add('orc-final');

    /* ---------- Formatação ---------- */
    function pc(parte, todo) { return num(todo) ? (num(parte) / num(todo)) * 100 : 0; }
    /** Percentual inteiro por arredondamento comum (43,4 dá 43), sem forçar
        a soma a 100; nunca fora de 0 a 100. */
    function pct(parte, todo) { return Math.max(0, Math.min(100, Math.round(pc(parte, todo)))); }
    function fmtPct(p) { return fmtInt(p) + '%'; }
    /** "1.114.861,03": o valor sem o R$, para as tabelas (a legenda diz que é em reais). */
    function semRs(v) { return fmtMoeda(v).replace('R$ ', ''); }
    /** "R$ 16,62 mi", ou "16,62 mi" quando a tela é estreita; "0" para o exercício sem valor. */
    function compacto(v, curto) { if (!num(v)) return '0'; const s = fmtCompacto(v); return curto ? s.replace('R$ ', '') : s; }
    /** O compacto em duas partes, para o número grande do destaque: "R$ 15,16" e " mi". */
    function partesCompacto(v) {
      const s = fmtCompacto(v);
      const m = /^(.*?)\s(mi|mil)$/.exec(s);
      return m ? { numero: m[1], unidade: ' ' + m[2] } : { numero: s, unidade: '' };
    }
    /** Rótulo de linha de grade: "R$ 5 mi", "R$ 2,5 mi", "R$ 500 mil". */
    function fmtEixo(v, curto) {
      const n = num(v);
      let s;
      if (n >= 1e6) s = (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
      else if (n >= 1e3) s = (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
      else s = fmtInt(n);
      return (curto ? '' : 'R$ ') + s;
    }
    function swatch(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
    function swatchTom(classe) { return '<span class="orc-sw ' + classe + '" aria-hidden="true"></span>'; }
    function nomeRubrica(k) { return NOME[k] || String(k).replace(/_/g, ' '); }
    function curtoRubrica(k) { return CURTO[k] || nomeRubrica(k); }
    /** Primeiro e último ano com valor numa série; null quando ela é toda zero. */
    function periodo(valores) {
      const com = anos.filter(function (_, i) { return num((valores || [])[i]) > 0; });
      return com.length ? { de: com[0], ate: com[com.length - 1] } : null;
    }
    function textoPeriodo(p) { return p ? (p.de === p.ate ? String(p.de) : p.de + ' a ' + p.ate) : ''; }
    /** Os valores por exercício de uma rubrica numa lista; zeros quando a linha não existe. */
    function valoresDe(lista, chave) {
      const l = linhaRubrica(lista, chave);
      return anos.map(function (_, i) { return l ? num((l.valores || [])[i]) : 0; });
    }
    function somaDe(lista) { return (lista || []).reduce(function (s, v) { return s + num(v); }, 0); }
    /** O total de uma rubrica numa lista: o da linha, ou a soma dos exercícios quando ele falta. */
    function totalRubrica(lista, chave) {
      const l = linhaRubrica(lista, chave);
      return l ? (l.total != null ? num(l.total) : somaDe(valoresDe(lista, chave))) : 0;
    }

    /* ---------- Largura de texto: medida num SVG-régua oculto dentro da
       seção, com a mesma classe do rótulo (fonte, peso e algarismos do CSS) ---------- */
    const SVGNS = 'http://www.w3.org/2000/svg';
    let regua = null, medidas = {};
    function medir(s, classe) {
      s = String(s);
      const chave = classe + '|' + s;
      if (medidas[chave] != null) return medidas[chave];
      let w = 0;
      try {
        if (!regua || !regua.isConnected) {
          regua = document.createElementNS(SVGNS, 'svg');
          regua.setAttribute('class', 'orc-regua');
          regua.setAttribute('aria-hidden', 'true');
          raiz.appendChild(regua);
        }
        const t = document.createElementNS(SVGNS, 'text');
        t.setAttribute('class', classe);
        t.textContent = s;
        regua.appendChild(t);
        w = t.getComputedTextLength();
        regua.removeChild(t);
      } catch (e) { w = 0; }
      if (!(w > 0)) w = s.length * FS * 0.62; // sem layout (aba oculta): uma estimativa folgada
      medidas[chave] = w;
      return w;
    }
    /** O texto inteiro quando cabe em `max` px; senão cortado com reticências,
        por palavra quando dá (o nome inteiro fica no title e na tabela). */
    function caber(s, classe, max) {
      s = String(s);
      if (medir(s, classe) <= max) return s;
      const palavras = s.split(' ');
      for (let k = palavras.length - 1; k >= 2; k--) {
        const t = palavras.slice(0, k).join(' ').replace(/[,;:]$/, '') + '…';
        if (medir(t, classe) <= max) return t;
      }
      let t = s;
      while (t.length > 1 && medir(t + '…', classe) > max) t = t.slice(0, -1);
      return t.replace(/\s+$/, '') + '…';
    }

    /* ---------- Os dados ---------- */
    const anos = Array.isArray(r.anos) ? r.anos.map(function (a) { return num(a); }) : [];
    const n = anos.length;
    const periodoTxt = n ? (n === 1 ? String(anos[0]) : anos[0] + ' a ' + anos[n - 1]) : '';
    const resumo = r.resumo || {};
    // As rubricas: as conhecidas na ordem do relatório, e qualquer outra do resumo no fim.
    const ORDEM = ORDEM_BASE.slice();
    (resumo.rubricas || []).forEach(function (x) {
      if (x && x.rubrica && x.rubrica !== 'Total' && ORDEM.indexOf(x.rubrica) < 0) ORDEM.push(x.rubrica);
    });
    /** O total e os valores por exercício de uma lista de rubricas: a linha
        Total, ou a soma das rubricas quando ela falta. */
    function serieTotal(lista, nome) {
      const t = linhaRubrica(lista, 'Total');
      const serie = t
        ? { total: num(t.total), valores: anos.map(function (_, i) { return num((t.valores || [])[i]); }) }
        : {
          total: ORDEM.reduce(function (s, k) { const l = linhaRubrica(lista, k); return s + num(l && l.total); }, 0),
          valores: anos.map(function (_, i) { return ORDEM.reduce(function (s, k) { return s + valoresDe(lista, k)[i]; }, 0); }),
        };
      // O dado desalinhado (um exercício a mais ou a menos, ou exercícios que
      // não somam o total da linha) fica no console, como os totais abaixo.
      // Um aviso por linha: a contagem errada já explica a soma que não fecha.
      const quem = nome || 'uma linha do orçamento';
      const soma = somaDe(serie.valores);
      if (t && (t.valores || []).length !== anos.length) {
        console.warn('[orçamento] ' + quem + ': ' + (t.valores || []).length + ' valores por exercício para ' + anos.length + ' exercícios.');
      } else if (Math.abs(soma - serie.total) > 1) {
        console.warn('[orçamento] ' + quem + ': os exercícios somam ' + fmtMoeda(soma) + ' e o total da linha é ' + fmtMoeda(serie.total) + '.');
      }
      return serie;
    }
    let rubricas = ORDEM.map(function (k) {
      const l = linhaRubrica(resumo.rubricas, k);
      return { chave: k, nome: nomeRubrica(k), total: l ? num(l.total) : 0, cor: COR[k] || '#999999' };
    }).filter(function (x) { return x.total > 0; });
    let somaRub = rubricas.reduce(function (s, x) { return s + x.total; }, 0);
    const comite = r.comite || {};
    const insts = Array.isArray(comite.instituicoes) ? comite.instituicoes.filter(Boolean) : [];
    const instSeries = insts.map(function (inst) { return serieTotal(inst.rubricas, 'Comitê Gestor, ' + String(inst.ies || 'instituição sem sigla')); });
    const somaInsts = instSeries.reduce(function (s, x) { return s + x.total; }, 0);
    const totalComite = insts.length ? somaInsts : num(comite.total);
    if (insts.length && num(comite.total) && Math.abs(num(comite.total) - somaInsts) > 1) {
      console.warn('[orçamento] comite.total (' + fmtMoeda(comite.total) + ') difere da soma das instituições (' + fmtMoeda(somaInsts) + '); a seção usa a soma.');
    }
    // O Comitê Gestor entra quando tem valor: instituições todas zeradas não
    // viram linha, fato nem cartão de zeros.
    const temComite = totalComite > 0;
    const ies = (Array.isArray(r.ies) ? r.ies : []).filter(Boolean).slice().sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    const corIes = {}, ordemIes = {};
    ies.forEach(function (i) { corIes[i.sigla] = hexValido(i.cor) ? i.cor : '#999999'; ordemIes[i.sigla] = num(i.ordem) || 99; });
    const coordenadora = (ies.find(function (i) { return i.papel === 'coordenadora'; }) || {}).sigla || '';
    const temas = (Array.isArray(r.temas) ? r.temas : []).filter(Boolean).slice().sort(function (a, b) { return num(a.numero) - num(b.numero); });
    // Os programas, com rótulo de reserva para o registro incompleto (sem
    // nome ou sem instituição), em vez de "undefined" na tela e no nome do
    // botão; o sem instituição não conta como instituição.
    const ppgs = (Array.isArray(r.ppgs) ? r.ppgs : []).filter(Boolean).map(function (p) {
      const nome = String(p.ppg || '').trim(), sigla = String(p.ies || '').trim();
      return nome && sigla ? p : Object.assign({}, p, { ppg: nome || 'Programa sem nome', ies: sigla || 'Sem instituição', semIes: !sigla });
    });
    const grupos = (((r.analises || {}).bolsas || {}).grupos) || [];
    function grupo(chave) { return grupos.find(function (g) { return g && g.chave === chave; }) || null; }
    const bolsasRede = grupo('rede');
    const bolsasComite = grupo('comite_gestor');

    // A rampa da cor da rede, um tom por tema (quatro no mínimo, os do CSS),
    // nas variáveis que o CSS lê por tema. Do quinto tema em diante, as
    // classes dos tons vão numa folha própria, dentro da raiz.
    const base = hexValido(r.cor_primaria) ? String(r.cor_primaria).trim() : '#2E7D32';
    const nTons = Math.max(4, temas.length);
    const rampaClara = rampa(base, RAMPA_CLARO, PAPEL_CLARO, nTons);
    const rampaEscura = rampa(base, RAMPA_ESCURO, PAPEL_ESCURO, nTons);
    let estiloTons = '';
    rampaClara.forEach(function (c, i) {
      const k = i + 1;
      raiz.style.setProperty('--orc-t' + k + '-claro', c);
      raiz.style.setProperty('--orc-t' + k + '-claro-ink', tinta(c));
      raiz.style.setProperty('--orc-t' + k + '-escuro', rampaEscura[i]);
      raiz.style.setProperty('--orc-t' + k + '-escuro-ink', tinta(rampaEscura[i]));
      if (k > 4) {
        estiloTons += '.orc-final .orc-tom-' + k + '{--tom:var(--orc-t' + k + '-claro);--tom-ink:var(--orc-t' + k + '-claro-ink)}'
          + 'html.darkmode .orc-final .orc-tom-' + k + '{--tom:var(--orc-t' + k + '-escuro);--tom-ink:var(--orc-t' + k + '-escuro-ink)}';
      }
    });
    if (temas.length > 4) {
      console.warn('[orçamento] ' + temas.length + ' temas: a rampa da cor da rede passa no piso de ΔE 15 entre vizinhos com até quatro tons; com mais, os vizinhos ficam próximos e cada tema se distingue também pelo número e pelo rótulo.');
    }
    function tomDe(i) { return 'orc-tom-' + (i + 1); }

    // Os temas, com número, tom, valores por exercício, PPGs e bolsas.
    const modTemas = temas.map(function (t, i) {
      const numero = t.numero != null && num(t.numero) ? num(t.numero) : i + 1;
      const nome = String(t.tema || ('Tema ' + numero));
      const st = serieTotal(t.rubricas, 'Tema ' + numero);
      const doTema = ppgs.filter(function (p) { return Array.isArray(p.temas) && p.temas.indexOf(t.tema) !== -1; });
      const nIes = {};
      doTema.forEach(function (p) { if (!p.semIes) nIes[p.ies] = true; });
      return {
        t: t, idx: i, numero: numero, nome: nome, tom: tomDe(i),
        curto: numero + '. ' + nomeCurto(nome), curtissimo: numero + '. ' + nomeCurto(nome, true),
        total: st.total, valores: st.valores,
        ppgs: doTema, nIes: Object.keys(nIes).length, bolsas: grupo('tema-' + numero),
      };
    });
    const cgPorAno = anos.map(function (_, i) { return instSeries.reduce(function (s, x) { return s + x.valores[i]; }, 0); });

    // As séries do gráfico e das linhas: os temas e, se houver, o Comitê Gestor.
    const series = modTemas.map(function (m) {
      return { chave: 'tema-' + m.idx, tom: m.tom, nome: m.nome, curto: m.curto, curtissimo: m.curtissimo, valores: m.valores, total: m.total, tema: m };
    });
    const cgSerie = temComite ? { chave: 'cg', tom: 'orc-tom-cg', nome: 'Comitê Gestor', curto: 'Comitê Gestor', curtissimo: 'Comitê Gestor', valores: cgPorAno, total: totalComite } : null;
    const legendaSeries = cgSerie ? series.concat([cgSerie]) : series;
    const pilha = (cgSerie ? [cgSerie] : []).concat(series.slice().reverse());

    // O total da seção e a base de todo percentual: o total do resumo, ou a
    // soma das linhas (temas e Comitê Gestor) quando ele discorda dela em mais
    // de R$ 1. Assim temas e Comitê saem da mesma base e nenhuma parcela
    // passa de 100%.
    const totalTemas = modTemas.reduce(function (s, m) { return s + m.total; }, 0);
    const somaLinhas = totalTemas + (cgSerie ? totalComite : 0);
    const totalResumo = num(resumo.total);
    let total = totalResumo || somaLinhas;
    if (totalResumo && somaLinhas && Math.abs(totalResumo - somaLinhas) > 1) {
      console.warn('[orçamento] resumo.total (' + fmtMoeda(totalResumo) + ') difere da soma dos temas e do Comitê Gestor (' + fmtMoeda(somaLinhas) + '); a seção usa a soma.');
      total = somaLinhas;
    }
    if (modTemas.length && num(resumo.total_temas) && Math.abs(num(resumo.total_temas) - totalTemas) > 1) {
      console.warn('[orçamento] resumo.total_temas (' + fmtMoeda(resumo.total_temas) + ') difere da soma dos temas (' + fmtMoeda(totalTemas) + '); a seção usa a soma.');
    }
    // A faixa por rubrica: as rubricas do resumo. Quando elas não fecham com
    // o total e as das linhas (temas e Comitê Gestor) fecham, a faixa usa as
    // das linhas, para o cartão 1 falar de um total só.
    if (total && Math.abs(somaRub - total) > 1) {
      const dasLinhas = ORDEM.map(function (k) {
        const v = modTemas.reduce(function (s, m) { return s + totalRubrica(m.t.rubricas, k); }, 0)
          + (cgSerie ? insts.reduce(function (s, inst) { return s + totalRubrica(inst.rubricas, k); }, 0) : 0);
        return { chave: k, nome: nomeRubrica(k), total: v, cor: COR[k] || '#999999' };
      }).filter(function (x) { return x.total > 0; });
      const somaDasLinhas = dasLinhas.reduce(function (s, x) { return s + x.total; }, 0);
      if (dasLinhas.length && Math.abs(somaDasLinhas - total) <= 1) {
        if (somaRub) console.warn('[orçamento] as rubricas do resumo somam ' + fmtMoeda(somaRub) + ' e o total é ' + fmtMoeda(total) + '; a faixa por rubrica usa as rubricas dos temas e do Comitê Gestor.');
        rubricas = dasLinhas;
        somaRub = somaDasLinhas;
      } else if (somaRub) {
        console.warn('[orçamento] as rubricas somam ' + fmtMoeda(somaRub) + ' e o total é ' + fmtMoeda(total) + '; a faixa por rubrica usa a soma das rubricas.');
      }
    }
    // Sem valor nenhum (o resumo ainda sem o orçamento), a seção diz isso e
    // não desenha cartões de zeros.
    if (!(total > 0)) {
      raiz.innerHTML = '<header class="orc-cab"><h2 class="orc-cab-titulo">' + esc('Orçamento da Rede' + (periodoTxt ? ', ' + periodoTxt : '')) + '</h2></header>'
        + '<div class="orc-colunas"><div class="orc-col">' + api.painel({
          id: 'orc-quanto', classe: 'orc-cartao orc-c1', tag: 'Total', icone: icone('fi-rr-coins'), titulo: 'Quanto a Rede tem?',
          medida: 'O total da proposta e a parte de cada rubrica.',
          corpo: '<p class="orc-leitura">Os valores do orçamento da Rede ainda não foram publicados.</p>',
          destaque: null, fonte: 'Proposta da Rede no Edital CAPES-Global.edu.',
        }) + '</div></div>';
      return;
    }

    // Por exercício: temas, Comitê, total (o topo da pilha) e acumulado.
    const porAno = anos.map(function (a, i) {
      const doTemas = modTemas.reduce(function (s, m) { return s + m.valores[i]; }, 0);
      const cg = cgSerie ? cgPorAno[i] : 0;
      return { ano: a, i: i, temas: doTemas, cg: cg, total: doTemas + cg, acumulado: 0 };
    });
    porAno.forEach(function (o, i) { o.acumulado = (i ? porAno[i - 1].acumulado : 0) + o.total; });
    const maxAno = Math.max.apply(null, porAno.map(function (o) { return o.total; }).concat([0]));
    const iMax = maxAno > 0 ? porAno.findIndex(function (o) { return o.total === maxAno; }) : -1;
    const iPrimeiroTemas = porAno.findIndex(function (o) { return o.temas > 0; });
    const iUltimo = n - 1;
    const acumFinal = n ? porAno[n - 1].acumulado : 0;
    const pctAnos = porAno.map(function (o) { return pct(o.total, total); });
    const soComite = porAno.filter(function (o) { return o.total > 0 && o.temas === 0; }).map(function (o) { return o.ano; });

    // Os percentuais, um por fato: rubricas sobre a soma das rubricas (a faixa
    // é a composição delas); temas e Comitê sobre o total da seção.
    const pctRubricas = rubricas.map(function (x) { return pct(x.total, somaRub); });
    const pctTemas = pct(totalTemas, total);
    const pctComite = cgSerie ? pct(totalComite, total) : 0;
    const destinosVals = modTemas.map(function (m) { return m.total; }).concat(cgSerie ? [totalComite] : []);

    /* ============================================================
     * 1. Quanto a Rede tem?  Herói (A), fatos (G), faixa por rubrica.
     * ============================================================ */
    const mHero = /^(R\$)\s(.+?)\s(mi|mil)$/.exec(fmtCompacto(total));
    const heroiNum = mHero
      ? '<span class="orc-hero-moeda">' + esc(mHero[1]) + '</span>' + esc(mHero[2]) + '<span class="orc-hero-unid">' + esc(mHero[3]) + '</span>'
      : esc(fmtCompacto(total));
    const exterior = bolsasRede ? (bolsasRede.destinos || []).find(function (d) { return d && d.chave === 'exterior'; }) : null;
    const fatos = [];
    if (modTemas.length) fatos.push({ rot: 'Temas de pesquisa', val: fmtPct(pctTemas), sub: fmtCompacto(totalTemas) });
    if (cgSerie) fatos.push({ rot: 'Comitê Gestor', val: fmtPct(pctComite), sub: fmtCompacto(totalComite) });
    if (ppgs.length) fatos.push({ rot: 'Programas', val: fmtInt(ppgs.length), sub: ies.length ? 'em ' + extenso(ies.length, 'instituição', 'instituições', true) : '' });
    if (bolsasRede && num(bolsasRede.cotas)) fatos.push({ rot: 'Cotas de bolsa', val: fmtInt(bolsasRede.cotas), sub: exterior && num(exterior.cotas) ? fmtInt(exterior.cotas) + ' no exterior' : (bolsasRede.modalidades || []).length ? 'em ' + plural(bolsasRede.modalidades.length, 'modalidade', 'modalidades') : '' });
    const fatosHtml = fatos.length ? '<dl class="orc-fatos">' + fatos.map(function (f) {
      return '<div><dt>' + esc(f.rot) + '</dt><dd>' + esc(f.val) + (f.sub ? '<small>' + esc(f.sub) + '</small>' : '') + '</dd></div>';
    }).join('') + '</dl>' : '';

    const descFaixa = 'Composição do orçamento por rubrica: ' + rubricas.map(function (x, i) {
      return x.nome + ', ' + fmtCompacto(x.total) + ' (' + fmtPct(pctRubricas[i]) + ')';
    }).join('; ') + '.';
    // Cada segmento cresce e encolhe na proporção exata (flex 1 1 <parte>%):
    // as bases somam 100% mais os vãos, e o encolhimento proporcional fecha
    // a faixa sem cortar o último.
    const faixa = rubricas.length ? '<p class="orc-rotulo">Por rubrica</p>'
      + '<div class="orc-faixa" role="img" aria-label="' + esc(descFaixa) + '">'
      + rubricas.map(function (x, i) {
        return '<span class="orc-faixa-seg" style="flex:1 1 ' + pc(x.total, somaRub).toFixed(4) + '%;background:' + esc(x.cor) + ';color:' + tinta(x.cor) + '" title="' + esc(x.nome + ': ' + fmtCompacto(x.total)) + '">'
          + '<span class="orc-faixa-rot">' + esc(fmtPct(pctRubricas[i])) + '</span></span>';
      }).join('')
      + '</div>'
      + '<ul class="orc-legenda-lista">' + rubricas.map(function (x, i) {
        return '<li>' + swatch(x.cor)
          + '<span class="orc-leg-nome">' + esc(x.nome) + '</span>'
          + '<span class="orc-leg-val">' + esc(fmtCompacto(x.total)) + '</span>'
          + '<span class="orc-leg-pct">' + esc(fmtPct(pctRubricas[i])) + '</span></li>';
      }).join('') + '</ul>'
      : '<p class="orc-leitura">A proposta não traz a composição por rubrica.</p>';

    const corpoQuanto = '<div class="orc-hero">'
      + '<p class="orc-hero-num">' + heroiNum + '</p>'
      + '<p class="orc-hero-sub">' + esc(fmtMoeda(total)) + (periodoTxt ? ' aprovados para ' + esc(periodoTxt) : ' aprovados') + '</p>'
      + '</div>'
      + fatosHtml
      + faixa;
    const bolsasRub = rubricas.find(function (x) { return x.chave === 'bolsas'; });
    const custeioRubs = rubricas.filter(function (x) { return x.chave !== 'bolsas'; });
    const custeio = custeioRubs.reduce(function (s, x) { return s + x.total; }, 0);
    const maiorRub = rubricas.slice().sort(function (a, b) { return b.total - a.total; })[0];
    // A rubrica Bolsas (o teto) e a soma das cotas: só se diz "em N cotas"
    // junto do valor da rubrica quando os dois batem; senão a fonte explica.
    const cotasRede = bolsasRede ? num(bolsasRede.cotas) : 0;
    const valorCotas = bolsasRede ? num(bolsasRede.valor) : 0;
    const difCotas = bolsasRub && cotasRede && valorCotas ? bolsasRub.total - valorCotas : 0;
    const cotasBatem = !!(bolsasRub && cotasRede && valorCotas && Math.abs(difCotas) <= 1);
    const destaqueQuanto = bolsasRub
      ? {
        icone: 'fi-rr-graduation-cap', numero: fmtInt(pctRubricas[rubricas.indexOf(bolsasRub)]), unidade: '%',
        texto: 'do orçamento são bolsas: ' + fmtCompacto(bolsasRub.total)
          + (cotasBatem ? ', em ' + plural(cotasRede, 'cota', 'cotas') : '')
          + (custeioRubs.length ? '. O custeio (' + listar(custeioRubs.map(function (x) { return minuscula(curtoRubrica(x.chave)); })) + ') soma ' + fmtCompacto(custeio) + '.' : '.'),
      }
      : maiorRub
        ? { icone: 'fi-rr-coins', numero: fmtInt(pctRubricas[rubricas.indexOf(maiorRub)]), unidade: '%', texto: 'do orçamento vão para ' + minuscula(maiorRub.nome) + ': ' + fmtCompacto(maiorRub.total) + '.' }
        : total > 0
          ? { icone: 'fi-rr-coins', numero: partesCompacto(total).numero, unidade: partesCompacto(total).unidade, texto: 'é o orçamento aprovado da Rede.' }
          : null;
    let notaCotas = '';
    if (bolsasRub && cotasRede && valorCotas && Math.abs(difCotas) > 1) {
      notaCotas = ' ' + (cotasRede === 1 ? 'A única cota soma ' : 'As ' + fmtInt(cotasRede) + ' cotas somam ') + fmtCompacto(valorCotas) + '; '
        + (difCotas > 0
          ? fmtCompacto(difCotas) + ' do teto de bolsas não foram distribuídos em cotas.'
          : 'passam ' + fmtCompacto(-difCotas) + ' do teto de bolsas.');
    }
    const cartaoQuanto = api.painel({
      id: 'orc-quanto', classe: 'orc-cartao orc-c1', tag: 'Total', icone: icone('fi-rr-coins'),
      titulo: 'Quanto a Rede tem?',
      // A medida diz só o que o cartão mostra: o olho da seção e a linha sob
      // o número já dizem "aprovado" e o período, e a legenda nomeia as rubricas.
      medida: rubricas.length ? 'O total da proposta e a parte de cada rubrica.' : 'O total da proposta.',
      corpo: corpoQuanto,
      destaque: destaqueQuanto,
      fonte: 'Proposta aprovada da Rede no Edital CAPES-Global.edu, em reais'
        + (modTemas.length && cgSerie ? ': os temas somados ao Comitê Gestor' : modTemas.length ? ': a soma dos temas' : cgSerie ? ': o Comitê Gestor' : '')
        + '. Valores aprovados; a execução ainda não é pública.' + notaCotas,
    });

    /* ============================================================
     * 2. Para quem vai?  Temas e Comitê Gestor, com os PPGs de cada tema.
     * ============================================================ */
    const maxDestino = Math.max.apply(null, destinosVals.concat([1]));
    function blocoIes(lista) {
      const porIes = {};
      lista.forEach(function (p) { (porIes[p.ies] = porIes[p.ies] || []).push(p); });
      const siglas = Object.keys(porIes).sort(function (a, b) { return (ordemIes[a] || 99) - (ordemIes[b] || 99); });
      if (!siglas.length) return '<p class="orc-leitura">Nenhum programa vinculado a este tema no resumo público.</p>';
      return '<div class="orc-ies-grade">' + siglas.map(function (sg) {
        const l = porIes[sg];
        return '<div class="orc-ies">'
          + '<div class="orc-ies-cab"><span class="orc-ponto" style="background:' + esc(corIes[sg] || '#999999') + '" aria-hidden="true"></span>'
          + '<b>' + esc(sg) + '</b>' + (sg === coordenadora ? '<i>coordenadora</i>' : '') + '<span>' + esc(plural(l.length, 'PPG', 'PPGs')) + '</span></div>'
          + '<ul class="orc-ppgs">' + l.map(function (p) {
            const idx = ppgs.indexOf(p);
            const nc = corNota(p.nota);
            const selo = '<span class="orc-nota" style="background:' + esc(nc.bg) + ';color:' + esc(nc.text) + '" aria-hidden="true">' + esc(p.nota || '?') + '</span>';
            // O nome curto: programa, nota e instituição; o que o botão faz vai na descrição.
            const rotulo = p.ppg + (p.nota ? ', nota ' + p.nota : '') + ', ' + sg;
            return '<li>' + (p.orcamento && idx >= 0
              ? '<button type="button" class="orc-ppg-btn" data-ppg="' + idx + '" aria-haspopup="dialog" aria-label="' + esc(rotulo) + '" aria-describedby="orc-ppg-dica">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></button>'
              : '<span class="orc-ppg-btn orc-ppg-texto">' + selo + '<span class="orc-ppg-nome">' + esc(p.ppg) + '</span></span>')
              + '</li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }
    function fichaDe(o) {
      const rubs = ORDEM.map(function (k) {
        const v = somaDe(valoresDe(o.rubricas, k));
        return v > 0 ? '<span class="orc-chip">' + swatch(COR[k] || '#999999') + esc(curtoRubrica(k) + ' ' + fmtCompacto(v)) + '</span>' : '';
      }).filter(Boolean).join('');
      const porEx = anos.map(function (a, j) {
        return o.valores[j] > 0 ? '<span class="orc-chip"><b>' + esc(a) + '</b> ' + esc(fmtCompacto(o.valores[j])) + '</span>' : '';
      }).filter(Boolean).join('');
      const g = o.bolsas;
      // O valor das cotas só sai quando a ficha não tem o chip da rubrica
      // Bolsas: o teto da rubrica e a soma das cotas não são o mesmo número
      // (a fonte do cartão 1 explica a diferença), e um rótulo só não pode
      // mostrar dois valores. O número conta cotas de cada modalidade: "80 de
      // doutorado sanduíche".
      const tetoBolsas = somaDe(valoresDe(o.rubricas, 'bolsas'));
      const modalidades = (g && g.modalidades) || [], destinos = (g && g.destinos) || [];
      return '<dl class="orc-ficha">'
        + (o.coordenador ? '<div><dt>Coordenação</dt><dd>' + esc(o.coordenador) + '</dd></div>' : '')
        + (rubs ? '<div><dt>Rubricas</dt><dd>' + rubs + '</dd></div>' : '')
        + (porEx ? '<div><dt>Por exercício</dt><dd>' + porEx + '</dd></div>' : '')
        + (g && num(g.cotas) ? '<div><dt>Bolsas</dt><dd>' + esc(plural(g.cotas, 'cota', 'cotas')
          + (num(g.valor) && !(tetoBolsas > 0) ? ', ' + fmtCompacto(g.valor) : '')
          + (modalidades.length ? ': ' + listar(modalidades.map(function (m) { return fmtInt(m.cotas) + ' de ' + minuscula(m.nome || m.chave); })) : '')
          + (destinos.length ? '; ' + listar(destinos.map(function (d) { return fmtInt(d.cotas) + ' ' + minuscula(d.nome || d.chave); })) : '')) + '</dd></div>' : '')
        + '</dl>';
    }
    /* Uma linha que abre (tema ou Comitê Gestor). O nome do botão é curto:
       "Tema 1 Biodiversidade e Sustentabilidade R$ 14,11 mi"; o percentual e
       a meta (programas, instituições, cotas) vão na descrição. */
    function linhaDestino(o) {
      const idPct = o.id + '-pct', idMeta = o.id + '-meta';
      return '<li class="orc-destino">'
        + '<button type="button" class="orc-destino-cab" aria-expanded="false" aria-controls="' + o.id + '" aria-describedby="' + idPct + ' ' + idMeta + '">'
        + (o.tema
          ? '<span class="orc-selo ' + o.tom + '"><span class="orc-sr">Tema </span>' + esc(o.selo) + '</span>'
          : '<span class="orc-selo ' + o.tom + '" aria-hidden="true">' + esc(o.selo) + '</span>')
        + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(o.nome) + '</span>'
        + '<span class="orc-destino-meta" id="' + idMeta + '" aria-hidden="true">' + esc(o.meta) + '</span></span>'
        + '<span class="orc-destino-val">' + esc(fmtCompacto(o.total)) + '<small id="' + idPct + '" aria-hidden="true">' + esc(fmtPct(o.pct) + ' do total') + '</small></span>'
        + CHEVRON
        + '<span class="orc-trilho" aria-hidden="true"><span class="orc-fill ' + o.tom + '" style="width:' + pc(o.total, maxDestino).toFixed(1) + '%"></span></span>'
        + '</button>'
        + '<div class="orc-destino-corpo ' + o.tom + '" id="' + o.id + '" hidden>' + o.corpo + '</div>'
        + '</li>';
    }
    const linhasTemas = modTemas.map(function (m) {
      const g = m.bolsas;
      return linhaDestino({
        id: 'orc-tema-' + m.idx, tema: true, selo: String(m.numero), tom: m.tom, nome: m.nome, total: m.total, pct: pct(m.total, total),
        meta: plural(m.ppgs.length, 'programa', 'programas') + ' em ' + plural(m.nIes, 'instituição', 'instituições')
          + (g && num(g.cotas) ? ' · ' + plural(g.cotas, 'cota de bolsa', 'cotas de bolsa') : ''),
        corpo: fichaDe({ rubricas: m.t.rubricas, valores: m.valores, bolsas: g, coordenador: m.t.coordenador }) + blocoIes(m.ppgs),
      });
    });
    const periodoComite = periodo(cgPorAno);
    // O Comitê Gestor: a mesma ficha dos temas (rubricas, exercícios, bolsas);
    // as instituições estão no cartão "Quem executa no Comitê Gestor?".
    const rubricasComite = ORDEM.map(function (k) {
      return { rubrica: k, valores: anos.map(function (_, i) { return insts.reduce(function (s, inst) { return s + valoresDe(inst.rubricas, k)[i]; }, 0); }) };
    });
    const linhaComite = cgSerie ? linhaDestino({
      id: 'orc-cg', tema: false, selo: 'CG', tom: 'orc-tom-cg', nome: 'Comitê Gestor', total: totalComite, pct: pctComite,
      meta: plural(insts.length, 'instituição', 'instituições')
        + (bolsasComite && num(bolsasComite.cotas) ? ' · ' + plural(bolsasComite.cotas, 'cota de bolsa', 'cotas de bolsa') : '')
        + (periodoComite ? ' · ' + textoPeriodo(periodoComite) : ''),
      corpo: fichaDe({ rubricas: rubricasComite, valores: cgPorAno, bolsas: bolsasComite, coordenador: '' })
        + '<p class="orc-leitura">A gestão da Rede' + (insts.length ? ': ' + listar(insts.map(function (i) { return String(i.ies || ''); }).filter(Boolean)) : '') + '.</p>',
    }) : '';
    const corpoQuem = (linhasTemas.length || linhaComite)
      ? '<ol class="orc-destinos">' + linhasTemas.join('') + linhaComite + '</ol>'
      : '<p class="orc-leitura">A proposta não traz valores por tema.</p>';
    // O destaque diz o que a fileira de fatos do cartão 1 não diz: o maior
    // tema e a faixa dos temas (sem repetir os 88% nem o valor do Comitê).
    let destaqueQuem = null;
    if (modTemas.length) {
      const ord = modTemas.slice().sort(function (a, b) { return b.total - a.total; });
      const maior = ord[0], menor = ord[ord.length - 1];
      const p = partesCompacto(maior.total);
      let texto;
      if (modTemas.length === 1) texto = 'para ' + nomeCurto(maior.nome) + ', o único tema de pesquisa.';
      else if (maior.total - menor.total < 1) texto = 'para cada um dos ' + extenso(modTemas.length, 'tema', 'temas') + ' de pesquisa.';
      else texto = 'para ' + nomeCurto(maior.nome) + ', o maior tema; o menor, ' + nomeCurto(menor.nome) + ', fica com ' + fmtCompacto(menor.total) + '.';
      destaqueQuem = { icone: 'fi-rr-sitemap', numero: p.numero, unidade: p.unidade, texto: texto };
    } else if (cgSerie && totalComite > 0) {
      destaqueQuem = { icone: 'fi-rr-sitemap', numero: fmtInt(pctComite), unidade: '%', texto: 'do orçamento ficam com o Comitê Gestor: ' + fmtCompacto(totalComite) + '.' };
    } else if (total > 0) {
      const p = partesCompacto(total);
      destaqueQuem = { icone: 'fi-rr-sitemap', numero: p.numero, unidade: p.unidade, texto: 'aprovados, sem detalhamento por destino.' };
    }
    const fontePpg = (r.ppgs_orcamento && r.ppgs_orcamento.fonte) ? String(r.ppgs_orcamento.fonte) : 'rateio estimado';
    const cartaoQuem = api.painel({
      id: 'orc-quem', classe: 'orc-cartao orc-c2', tag: 'Temas e Comitê Gestor', icone: icone('fi-rr-sitemap'),
      titulo: 'Para quem vai?',
      medida: 'O orçamento entre ' + (modTemas.length ? 'os ' + extenso(modTemas.length, 'tema', 'temas') + ' de pesquisa' : 'os temas') + (cgSerie ? ' e o Comitê Gestor' : '') + '. '
        + 'Toque num tema para ver os programas de pós-graduação que o compõem, por instituição; o nome do programa abre o orçamento dele.',
      corpo: corpoQuem,
      destaque: destaqueQuem,
      fonte: 'Valores por tema da proposta aprovada. Orçamento por programa: ' + fontePpg + '; o teto que vale é o do tema.',
    });

    /* ============================================================
     * 3. Quando?  Áreas empilhadas por exercício (E) e o acumulado.
     * ============================================================ */
    /** A geometria comum aos dois gráficos (o mesmo eixo do tempo): margens
        pela largura real dos textos, a posição de cada exercício. */
    function geometria(W) {
      const estreito = W < 480;
      const comRotulos = W >= 400;
      const rotulosDir = legendaSeries.map(function (sr) { return estreito ? sr.curtissimo : sr.curto; });
      const largRot = rotulosDir.reduce(function (m, s) { return Math.max(m, medir(s, 'orc-rot-dir')); }, 0);
      const passo = passoRedondo(maxAno || 1, 4);
      const ticks = [];
      for (let v = passo; v <= (maxAno || 1) * 1.001; v += passo) ticks.push(v);
      const largTick = ticks.reduce(function (m, v) { return Math.max(m, medir(fmtEixo(v, estreito), 'orc-tick')); }, medir('0', 'orc-tick'));
      const esq = Math.ceil(largTick) + 12;
      const dir = comRotulos ? Math.min(200, Math.ceil(largRot) + 30) : 14;
      const larg = Math.max(60, W - esq - dir);
      const banda = n > 1 ? larg / (n - 1) : larg;
      const xs = anos.map(function (_, i) { return esq + (n > 1 ? banda * i : larg / 2); });
      return { W: W, estreito: estreito, comRotulos: comRotulos, esq: esq, dir: dir, larg: larg, banda: banda, xs: xs, ticks: ticks };
    }
    function f1(v) { return v.toFixed(1); }
    /** A caixa de um texto de FS px, como o navegador a mede (Inter: uma
        altura de fonte acima da linha de base e um quarto abaixo). */
    function caixaTexto(x, y, w, ancora) {
      const x1 = ancora === 'end' ? x - w : ancora === 'start' ? x : x - w / 2;
      return { x1: x1, x2: x1 + w, y1: y - FS, y2: y + FS * 0.25 };
    }
    function colidem(a, b) { return a.x1 < b.x2 + 4 && a.x2 > b.x1 - 4 && a.y1 < b.y2 + 2 && a.y2 > b.y1 - 2; }
    /** Sobe o rótulo até ele não tocar nenhuma das caixas já postas. */
    function semColisao(rot, postas) {
      for (let volta = 0; volta < 20; volta++) {
        const outra = postas.find(function (p) { return colidem(rot.c, p); });
        if (!outra) return;
        rot.y = outra.y1 - 2 - FS * 0.25 - 0.5;
        rot.c = caixaTexto(rot.x, rot.y, rot.w, rot.ancora);
      }
    }

    function svgArea(g) {
      const W = g.W, esq = g.esq, dir = g.dir, xs = g.xs, banda = g.banda, estreito = g.estreito;
      const hArea = estreito ? 190 : (W >= 700 ? 240 : 210);
      const topo = 30;   // provisório: o ajuste final vem das caixas dos rótulos
      const y0 = topo + hArea;
      const kY = hArea / (maxAno || 1);
      // Os marcos sob o eixo: todos quando há espaço; só "maior exercício"
      // (sob o ano em negrito) quando a banda é estreita.
      const comMarcos = W >= 700 && banda >= 120;
      const marcosCurtos = banda < 150;
      const soMarcoMax = !comMarcos && n > 1 && iMax >= 0 && banda >= 48;
      const linhasMarcos = comMarcos ? Math.max.apply(null, anos.map(function (_, i) { return marcos(i, marcosCurtos).length; }).concat([0])) : (soMarcoMax ? 1 : 0);
      function xDentro(x, w) { return Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); }
      const yTopos = anos.map(function (_, i) { return y0 - porAno[i].total * kY; });
      function yTopoEm(x) {
        if (n < 2 || x <= xs[0]) return yTopos[0];
        if (x >= xs[n - 1]) return yTopos[n - 1];
        for (let j = 1; j < n; j++) {
          if (x <= xs[j]) {
            const t = (x - xs[j - 1]) / (xs[j] - xs[j - 1]);
            return yTopos[j - 1] + (yTopos[j] - yTopos[j - 1]) * t;
          }
        }
        return yTopos[n - 1];
      }
      function yMaisAlto(x1, x2) {
        let m = Math.min(yTopoEm(x1), yTopoEm(x2));
        xs.forEach(function (x, j) { if (x > x1 && x < x2) m = Math.min(m, yTopos[j]); });
        return m;
      }
      // As linhas sob o eixo: 0 é o ano (abaixo do "0" dos valores); 1, 2...
      // o rótulo baixo e os marcos, já abaixo da marca do maior exercício.
      function linha(k) { return k ? y0 + 25 + 16 * k : y0 + 21; }

      const postas = [];
      // Os rótulos diretos à direita, um por faixa, afastados quando se tocam
      // e erguidos se o conjunto passar do eixo.
      const direitos = [];
      if (g.comRotulos && pilha.length) {
        let baseV = anos.map(function () { return 0; });
        pilha.forEach(function (sr) {
          const sup = anos.map(function (_, i) { return baseV[i] + sr.valores[i]; });
          direitos.push({ sr: sr, y: y0 - ((baseV[n - 1] + sup[n - 1]) / 2) * kY });
          baseV = sup;
        });
        direitos.sort(function (a, b) { return a.y - b.y; });
        for (let j = 1; j < direitos.length; j++) {
          if (direitos[j].y < direitos[j - 1].y + 16) direitos[j].y = direitos[j - 1].y + 16;
        }
        const sobra = direitos[direitos.length - 1].y - (y0 - 4);
        if (sobra > 0) direitos.forEach(function (c) { c.y -= sobra; });
        direitos.forEach(function (c) {
          // O rótulo começa 25px depois da área e termina antes da borda do
          // SVG: o nome que passar disso ganha reticências.
          c.rot = caber(estreito ? c.sr.curtissimo : c.sr.curto, 'orc-rot-dir', dir - 27);
          c.w = medir(c.rot, 'orc-rot-dir');
          c.xt = W - dir + 25;
          c.c = caixaTexto(c.xt, c.y + 4, c.w, 'start');
          postas.push(c.c);
        });
      }
      // O total de cada exercício: centrado no ponto, dentro da área; erguido
      // se a pilha vizinha invadir o texto; sob o ano quando erguer o
      // afastaria demais do ponto; e, por fim, sem tocar outro rótulo.
      const rotulos = [];
      let temAbaixo = false;
      anos.forEach(function (_, i) {
        const v = porAno[i].total;
        if (!(v > 0)) return; // o exercício sem valor fica sem rótulo: o "0" do eixo já o diz
        const rot = compacto(v, estreito);
        const w = medir(rot, 'orc-col-val' + (i === iMax ? ' orc-col-max' : ''));
        const x = Math.max(esq + w / 2, Math.min(W - w / 2 - 2, xs[i]));
        const alto = yMaisAlto(x - w / 2 - 2, x + w / 2 + 2);
        const y = Math.min(yTopos[i] - 9, alto - 7);
        const abaixo = y < yTopos[i] - 34;
        if (abaixo) temAbaixo = true;
        rotulos.push({ i: i, rot: rot, w: w, x: abaixo ? xDentro(xs[i], w) : x, y: y, abaixo: abaixo, ancora: 'middle' });
      });
      rotulos.forEach(function (p) {
        if (p.abaixo) p.y = linha(1);
        p.c = caixaTexto(p.x, p.y, p.w, 'middle');
      });
      rotulos.filter(function (p) { return !p.abaixo; }).sort(function (a, b) { return a.x - b.x; }).forEach(function (p) {
        semColisao(p, postas);
        postas.push(p.c);
      });
      const primeiraMarco = 1 + (temAbaixo ? 1 : 0);
      const eixo = linha(primeiraMarco - 1 + linhasMarcos) - y0 + 8;

      let s = '';
      // Linhas de grade e os rótulos do eixo dos valores, com o zero.
      s += '<text class="orc-tick" x="' + (esq - 8) + '" y="' + f1(y0 + 4) + '" text-anchor="end">0</text>';
      let topoTicks = y0;
      g.ticks.forEach(function (v) {
        const y = y0 - v * kY;
        topoTicks = Math.min(topoTicks, y + 4 - FS);
        s += '<line class="orc-grade" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + f1(y) + '" y2="' + f1(y) + '"></line>'
          + '<text class="orc-tick" x="' + (esq - 8) + '" y="' + f1(y + 4) + '" text-anchor="end">' + esc(fmtEixo(v, estreito)) + '</text>';
      });
      s += '<line class="orc-eixo" x1="' + esq + '" x2="' + (W - dir) + '" y1="' + y0 + '" y2="' + y0 + '"></line>';

      // As áreas, de baixo para cima (Comitê Gestor, último tema, ..., tema 1).
      let baseV = anos.map(function () { return 0; });
      pilha.forEach(function (sr) {
        const sup = anos.map(function (_, i) { return baseV[i] + sr.valores[i]; });
        const d = 'M' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - sup[i] * kY); }).join(' L')
          + ' L' + xs.map(function (x, i) { return f1(x) + ',' + f1(y0 - baseV[i] * kY); }).reverse().join(' L') + ' Z';
        s += '<path class="orc-area ' + sr.tom + '" d="' + d + '"><title>' + esc(sr.nome + ': ' + fmtCompacto(sr.total) + (periodoTxt ? ' em ' + periodoTxt : '')) + '</title></path>';
        baseV = sup;
      });
      // O contorno do topo da pilha e os pontos: os valores são anuais.
      if (n > 1) s += '<path class="orc-topo" fill="none" d="M' + xs.map(function (x, i) { return f1(x) + ',' + f1(yTopos[i]); }).join(' L') + '"></path>';
      anos.forEach(function (_, i) {
        s += '<circle class="orc-ponto-ano' + (i === iMax ? ' orc-ponto-max' : '') + '" cx="' + f1(xs[i]) + '" cy="' + f1(yTopos[i]) + '" r="' + (i === iMax ? 4.5 : 4) + '"></circle>';
      });
      // O total de cada exercício.
      rotulos.forEach(function (p) {
        s += '<text class="orc-col-val' + (p.i === iMax ? ' orc-col-max' : '') + '" x="' + f1(p.x) + '" y="' + f1(p.y) + '" text-anchor="middle">' + esc(p.rot) + '</text>';
      });
      // O ano no eixo, a marca do maior e os marcos.
      anos.forEach(function (a, i) {
        s += '<line class="orc-eixo" x1="' + f1(xs[i]) + '" x2="' + f1(xs[i]) + '" y1="' + y0 + '" y2="' + (y0 + 4) + '"></line>';
        const wAno = medir(String(a), 'orc-ano-rotulo' + (i === iMax ? ' orc-ano-max' : ''));
        s += '<text class="orc-ano-rotulo' + (i === iMax ? ' orc-ano-max' : '') + '" x="' + f1(xDentro(xs[i], wAno)) + '" y="' + linha(0) + '" text-anchor="middle">' + esc(a) + '</text>';
        if (i === iMax) s += '<line class="orc-marca-max" x1="' + f1(xs[i] - 14) + '" x2="' + f1(xs[i] + 14) + '" y1="' + (y0 + 26) + '" y2="' + (y0 + 26) + '"></line>';
        const lista = comMarcos ? marcos(i, marcosCurtos) : (soMarcoMax && i === iMax ? ['maior exercício'] : []);
        lista.forEach(function (m, j) {
          const wm = medir(m, 'orc-marco' + (i === iMax ? ' orc-marco-max' : ''));
          s += '<text class="orc-marco' + (i === iMax ? ' orc-marco-max' : '') + '" x="' + f1(xDentro(xs[i], wm)) + '" y="' + linha(primeiraMarco + j) + '" text-anchor="middle">' + esc(m) + '</text>';
        });
      });
      direitos.forEach(function (c) {
        s += '<rect class="orc-rot-chave ' + c.sr.tom + '" x="' + (W - dir + 9.5) + '" y="' + f1(c.y - 2.5) + '" width="11" height="5" rx="2"></rect>'
          + '<text class="orc-rot-dir" x="' + c.xt + '" y="' + f1(c.y + 4) + '">' + esc(c.rot) + '</text>';
      });

      // O que sobe acima do topo provisório empurra o desenho para baixo.
      const minTopo = postas.reduce(function (m, c) { return Math.min(m, c.y1); }, topoTicks);
      const dy = Math.max(0, Math.ceil(4 - minTopo));
      const H = Math.ceil(dy + y0 + eixo);
      const descricao = 'Orçamento por exercício, empilhado por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ': '
        + anos.map(function (a, i) { return a + ' ' + fmtCompacto(porAno[i].total); }).join(', ') + '. Os valores exatos estão na tabela abaixo.';
      return '<svg class="orc-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(descricao) + '">'
        + '<title>' + esc(descricao) + '</title><g transform="translate(0,' + dy + ')">' + s + '</g></svg>';
    }

    /** O acumulado: painel próprio, mesmo eixo do tempo, escala própria, linha
        fina. O título fica em HTML acima dele; os rótulos não se tocam (caixa
        contra caixa, quem colide sobe) e o último, ancorado à direita, termina
        junto ao ponto. */
    function svgAcum(g) {
      const W = g.W, xs = g.xs, estreito = g.estreito;
      const hAcum = estreito ? 64 : 84;
      const topo = 24;   // provisório, como no gráfico de cima
      const yBase = topo + hAcum;
      const kA = hAcum / (acumFinal || 1);
      const pts = anos.map(function (_, i) { return { x: xs[i], y: yBase - porAno[i].acumulado * kA }; });
      function yLinhaEm(x) {
        if (n < 2 || x <= pts[0].x) return pts[0].y;
        if (x >= pts[n - 1].x) return pts[n - 1].y;
        for (let j = 1; j < n; j++) {
          if (x <= pts[j].x) return pts[j - 1].y + (pts[j].y - pts[j - 1].y) * (x - pts[j - 1].x) / (pts[j].x - pts[j - 1].x);
        }
        return pts[n - 1].y;
      }
      function yMaisAlto(x1, x2) {
        let m = Math.min(yLinhaEm(x1), yLinhaEm(x2));
        pts.forEach(function (p) { if (p.x > x1 && p.x < x2) m = Math.min(m, p.y); });
        return m;
      }
      const postas = [];
      const rotulos = [];
      anos.forEach(function (_, i) {
        const v = porAno[i].acumulado;
        if (!(v > 0)) return;
        const fim = i === n - 1;
        const rot = fim ? fmtCompacto(v) : compacto(v, estreito);
        const w = medir(rot, 'orc-acum-val' + (fim ? ' orc-acum-fim' : ''));
        const ancora = fim && n > 1 ? 'end' : 'middle';
        const x = ancora === 'end' ? Math.min(W - 2, pts[i].x + 6) : Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, pts[i].x));
        const x1 = ancora === 'end' ? x - w : x - w / 2;
        const y = Math.min(pts[i].y - 9, yMaisAlto(x1 - 2, x1 + w + 2) - 3 - FS * 0.25);
        const p = { i: i, rot: rot, w: w, x: x, y: y, ancora: ancora, fim: fim };
        p.c = caixaTexto(p.x, p.y, p.w, p.ancora);
        semColisao(p, postas);
        postas.push(p.c);
        rotulos.push(p);
      });
      const minTopo = postas.reduce(function (m, c) { return Math.min(m, c.y1); }, topo);
      const dy = Math.max(0, Math.ceil(4 - minTopo));
      const H = Math.ceil(dy + yBase + 8);
      let s = '<line class="orc-eixo" x1="' + g.esq + '" x2="' + (W - g.dir) + '" y1="' + yBase + '" y2="' + yBase + '"></line>';
      const linhaPts = pts.map(function (p) { return f1(p.x) + ',' + f1(p.y); });
      if (n > 1) {
        s += '<path class="orc-acum-area" d="M' + f1(pts[0].x) + ',' + yBase + ' L' + linhaPts.join(' L') + ' L' + f1(pts[n - 1].x) + ',' + yBase + ' Z"></path>';
        s += '<path class="orc-acum-linha" fill="none" d="M' + linhaPts.join(' L') + '"></path>';
      }
      pts.forEach(function (p) { s += '<circle class="orc-acum-ponto" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="4"></circle>'; });
      rotulos.forEach(function (p) {
        s += '<text class="orc-acum-val' + (p.fim ? ' orc-acum-fim' : '') + '" x="' + f1(p.x) + '" y="' + f1(p.y) + '" text-anchor="' + p.ancora + '">' + esc(p.rot) + '</text>';
      });
      const descricao = 'Orçamento acumulado ao fim de cada exercício: '
        + anos.map(function (a, i) { return a + ' ' + fmtCompacto(porAno[i].acumulado); }).join(', ') + '.';
      return '<svg class="orc-svg orc-svg-acum" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(descricao) + '">'
        + '<title>' + esc(descricao) + '</title><g transform="translate(0,' + dy + ')">' + s + '</g></svg>';
    }
    /** Os marcos de um exercício, curtos, para baixo do eixo. */
    function marcos(i, curtos) {
      const m = [];
      // A entrada dos temas só é marco quando há temas e eles não começam
      // no primeiro exercício.
      if (modTemas.length && porAno[i].total > 0 && porAno[i].temas === 0 && cgSerie) m.push('só o Comitê Gestor');
      if (i === iPrimeiroTemas && i > 0 && modTemas.length) m.push(curtos ? 'entram os temas' : 'entram os ' + extenso(modTemas.length, 'tema', 'temas'));
      if (i === iMax && n > 1) m.push('maior exercício');
      if (i === iUltimo && n > 1 && i !== iMax) m.push('último exercício');
      return m;
    }
    // A legenda em HTML (só quando o gráfico não tem os rótulos à direita).
    const legendaGrafico = '<ul class="orc-legenda" id="orc-legenda-grafico" aria-label="Legenda do gráfico">' + legendaSeries.map(function (sr) {
      return '<li>' + swatchTom(sr.tom) + esc(sr.curto) + '</li>';
    }).join('') + '</ul>';
    // A tabela exata, sem a coluna do acumulado (o gráfico dele está acima):
    // cabe sem rolar a partir de 760px; abaixo disso a coluna Exercício fica
    // fixa. A linha Total soma o que a tabela mostra (com o dado coerente, é
    // o total de cada linha; com o desalinhado, o console já avisou).
    const tabelaGrafico = n ? '<details class="orc-detalhes">'
      + '<summary><span class="orc-sum-abrir">Ver a tabela por exercício</span><span class="orc-sum-fechar">Ocultar a tabela</span>' + CHEVRON + '</summary>'
      + '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">Orçamento por exercício, por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ', com o total, em reais</caption>'
      + '<thead><tr><th scope="col">Exercício</th>' + legendaSeries.map(function (sr) {
        return '<th scope="col">' + swatchTom(sr.tom) + esc(sr.curto) + '</th>';
      }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
      + anos.map(function (a, i) {
        return '<tr><th scope="row">' + esc(a) + '</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.valores[i])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(porAno[i].total)) + '</td></tr>';
      }).join('')
      + '<tr class="orc-total"><th scope="row">Total</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(somaDe(sr.valores))) + '</td>'; }).join('')
      + '<td>' + esc(semRs(acumFinal)) + '</td></tr>'
      + '</tbody></table></div>' + DICA_ROLAGEM + '<p class="orc-leitura">Valores em reais.</p></details>' : '';
    let corpoQuando = n && maxAno > 0
      ? '<div class="orc-grafico-caixa" id="orc-grafico-caixa"></div>'
        + legendaGrafico
        + '<p class="orc-rotulo orc-acum-tit">Acumulado ao fim do exercício</p>'
        + '<div class="orc-grafico-caixa" id="orc-acum-caixa"></div>'
        + '<p class="orc-leitura">Os valores são anuais, marcados nos pontos; as áreas apenas ligam um exercício ao seguinte.</p>'
        + tabelaGrafico
      : '<p class="orc-leitura">A proposta não traz valores por exercício.</p>';
    // O destaque diz o que o gráfico não escreve: a parte do maior exercício
    // no total e o ano em que o acumulado passa da metade. O valor de cada
    // exercício está no ponto dele; os exercícios só do Comitê Gestor, na
    // medida e nos marcos sob o eixo.
    let destaqueQuando = null;
    if (n === 1 && maxAno > 0) {
      destaqueQuando = { icone: 'fi-rr-chart-histogram', numero: String(anos[0]), unidade: '', texto: 'é o único exercício: ' + fmtCompacto(porAno[0].total) + '.' };
    } else if (iMax >= 0) {
      const iMetade = porAno.findIndex(function (o) { return o.acumulado >= acumFinal / 2; });
      destaqueQuando = {
        icone: 'fi-rr-chart-histogram', numero: String(anos[iMax]), unidade: '',
        texto: 'é o exercício de maior valor, com ' + fmtPct(pctAnos[iMax]) + ' do total'
          + (iMetade >= 0 && iMetade < n - 1 ? '; ao fim de ' + anos[iMetade] + ', o acumulado chega a ' + fmtPct(pct(porAno[iMetade].acumulado, acumFinal)) + ' do total.' : '.'),
      };
    }
    let medidaQuando = 'O orçamento exercício a exercício, empilhado por ' + (modTemas.length ? 'tema' : 'destino') + (cgSerie ? ' e Comitê Gestor' : '') + ', e o acumulado ao fim de cada ano.'
      + (soComite.length && iPrimeiroTemas >= 0 ? ' Em ' + listar(soComite.map(String)) + ' só o Comitê Gestor tem valor; os temas entram em ' + anos[iPrimeiroTemas] + '.' : '');
    let fonteQuando = 'Soma, por exercício, das rubricas dos temas' + (cgSerie ? ' e das instituições do Comitê Gestor' : '') + ' na proposta aprovada.';

    /** O que uma opção do cartão Quando? recebe (prévia, ?quando=chave): os
        dados por exercício e por série, os formatadores e as réguas de texto
        do cartão. Cópias dos vetores, para a opção não mexer no cartão. */
    function contextoQuando() {
      const rubricasPorAno = ORDEM.map(function (k) {
        const valores = anos.map(function (_, i) {
          return modTemas.reduce(function (s, m) { return s + valoresDe(m.t.rubricas, k)[i]; }, 0)
            + (cgSerie ? insts.reduce(function (s, inst) { return s + valoresDe(inst.rubricas, k)[i]; }, 0) : 0);
        });
        return { chave: k, nome: nomeRubrica(k), curto: curtoRubrica(k), cor: COR[k] || '#999999', valores: valores, total: somaDe(valores) };
      }).filter(function (x) { return x.total > 0; });
      return {
        // Os dados
        anos: anos.slice(), n: n, periodoTxt: periodoTxt,
        porAno: porAno.map(function (o) { return Object.assign({}, o); }),
        series: series, cgSerie: cgSerie, legendaSeries: legendaSeries, pilha: pilha,
        rubricasPorAno: rubricasPorAno,
        total: total, totalTemas: totalTemas, totalComite: cgSerie ? totalComite : 0, temComite: !!cgSerie, nTemas: modTemas.length,
        maxAno: maxAno, iMax: iMax, iPrimeiroTemas: iPrimeiroTemas, iUltimo: iUltimo, acumFinal: acumFinal,
        pctAnos: pctAnos.slice(), soComite: soComite.slice(),
        // A formatação
        esc: esc, num: num, fmtMoeda: fmtMoeda, fmtCompacto: fmtCompacto, fmtInt: fmtInt, fmtPct: fmtPct, pct: pct, pc: pc,
        semRs: semRs, compacto: compacto, partesCompacto: partesCompacto, fmtEixo: fmtEixo, passoRedondo: passoRedondo,
        plural: plural, listar: listar, extenso: extenso, minuscula: minuscula, nomeCurto: nomeCurto,
        // O desenho
        FS: FS, f1: f1, medir: medir, caber: caber, caixaTexto: caixaTexto, colidem: colidem, semColisao: semColisao,
        swatch: swatch, swatchTom: swatchTom, marcos: marcos, CHEVRON: CHEVRON, ligarDicas: ligarDicas,
        // O que o cartão já tem
        legendaGrafico: legendaGrafico, tabelaGrafico: tabelaGrafico,
        raiz: raiz, sinal: controle.signal,
      };
    }
    /** A dica sob o ponteiro das opções do Quando? (prévia): toda marca com
        data-dica="Primeira linha|segunda linha" mostra a dica ao passar o
        ponteiro, ao tocar ou ao receber o foco; a primeira linha vai em
        negrito. A dica mora na caixa da opção (posição relativa) e volta a
        ela se um redesenho a tirar; a marca sob o ponteiro ganha a classe
        orc-dica-ativa e a caixa, orc-dica-on (para a opção esmaecer as
        outras, se quiser). Chamar de novo na mesma caixa não liga nada em
        dobro. */
    function ligarDicas(caixa) {
      if (!caixa || caixa._orcDicas) return;
      caixa._orcDicas = true;
      if (getComputedStyle(caixa).position === 'static') caixa.style.position = 'relative';
      const dica = document.createElement('div');
      dica.className = 'orc-quando-dica';
      dica.setAttribute('role', 'tooltip');
      dica.hidden = true;
      let atual = null;
      function limpar() {
        caixa.querySelectorAll('.orc-dica-ativa').forEach(function (e) { e.classList.remove('orc-dica-ativa'); });
      }
      function mostrar(alvo, x, y) {
        if (!dica.isConnected) caixa.appendChild(dica);
        if (alvo !== atual) {
          atual = alvo;
          dica.innerHTML = String(alvo.getAttribute('data-dica') || '').split('|').map(function (l, i) {
            return i ? '<span>' + esc(l) + '</span>' : '<b>' + esc(l) + '</b>';
          }).join('');
          limpar();
          alvo.classList.add('orc-dica-ativa');
          caixa.classList.add('orc-dica-on');
        }
        dica.hidden = false;
        const cr = caixa.getBoundingClientRect();
        const dw = dica.offsetWidth, dh = dica.offsetHeight;
        let esq = x - cr.left + 14;
        if (esq + dw > cr.width) esq = x - cr.left - dw - 14;
        esq = Math.max(0, Math.min(cr.width - dw, esq));
        let topo = y - cr.top - dh - 12;
        if (topo < 0) topo = y - cr.top + 18;
        dica.style.left = Math.round(esq) + 'px';
        dica.style.top = Math.round(topo) + 'px';
      }
      function esconder() {
        if (!atual && dica.hidden) return;
        atual = null;
        dica.hidden = true;
        limpar();
        caixa.classList.remove('orc-dica-on');
      }
      function sobPonteiro(ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-dica]') : null;
        if (alvo && caixa.contains(alvo)) mostrar(alvo, ev.clientX, ev.clientY); else esconder();
      }
      caixa.addEventListener('pointermove', sobPonteiro, comSinal);
      caixa.addEventListener('pointerdown', sobPonteiro, comSinal);
      caixa.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') esconder(); }, comSinal);
      document.addEventListener('pointerdown', function (ev) { if (!caixa.contains(ev.target)) esconder(); }, comSinal);
      caixa.addEventListener('focusin', function (ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-dica]') : null;
        if (alvo && caixa.contains(alvo)) { const r = alvo.getBoundingClientRect(); mostrar(alvo, r.left + r.width / 2, r.top); }
      }, comSinal);
      caixa.addEventListener('focusout', esconder, comSinal);
      window.addEventListener('scroll', esconder, { passive: true, signal: controle.signal });
    }
    /* Prévia: ?quando=chave troca o gráfico deste cartão por uma opção
       registrada em window.CGT_ORC_QUANDO_EXTRA[chave] (arquivos
       propostas/quando-<chave>.js e .css). A opção recebe contextoQuando()
       e devolve { corpo, desenhar(largura, caixa), medida, destaque, fonte,
       tabela }. Sem o parâmetro, com chave desconhecida ou se a opção
       falhar, fica o gráfico de áreas. */
    let opcaoQuando = null;
    if (n && maxAno > 0) {
      let chaveQ = '';
      try { chaveQ = new URLSearchParams(window.location.search).get('quando') || ''; } catch (e) { chaveQ = ''; }
      const registro = window.CGT_ORC_QUANDO_EXTRA || {};
      if (chaveQ && /^[a-z0-9-]+$/.test(chaveQ) && typeof registro[chaveQ] === 'function') {
        try {
          const oq = registro[chaveQ](contextoQuando());
          if (oq && typeof oq.corpo === 'string') opcaoQuando = Object.assign({ chave: chaveQ }, oq);
        } catch (e) {
          console.error('[orçamento] a opção ?quando=' + chaveQ + ' falhou; fica o gráfico de áreas.', e);
        }
      } else if (chaveQ) {
        console.warn('[orçamento] ?quando=' + chaveQ + ' não está registrada; fica o gráfico de áreas.');
      }
    }
    if (opcaoQuando) {
      corpoQuando = '<div class="orc-quando-opcao orc-quando-' + opcaoQuando.chave + '" id="orc-quando-opcao" data-quando="' + opcaoQuando.chave + '">' + opcaoQuando.corpo + '</div>'
        + (opcaoQuando.tabela === false ? '' : tabelaGrafico);
      if (typeof opcaoQuando.medida === 'string') medidaQuando = opcaoQuando.medida;
      if (opcaoQuando.destaque !== undefined) destaqueQuando = opcaoQuando.destaque;
      if (typeof opcaoQuando.fonte === 'string') fonteQuando = opcaoQuando.fonte;
    }
    const cartaoQuando = api.painel({
      id: 'orc-quando', classe: 'orc-cartao orc-c3', tag: 'Exercícios', icone: icone('fi-rr-calendar'),
      titulo: 'Quando?',
      medida: medidaQuando,
      corpo: corpoQuando,
      destaque: destaqueQuando,
      fonte: fonteQuando,
    });

    /* ============================================================
     * 4. Quem executa no Comitê Gestor?  Barras por instituição (D).
     * ============================================================ */
    let cartaoComite = '';
    if (insts.length && totalComite > 0) {
      const RUB_COMITE = ORDEM.filter(function (k) { return insts.some(function (inst) { return somaDe(valoresDe(inst.rubricas, k)) > 0; }); });
      const totalRub = {};
      RUB_COMITE.forEach(function (k) { totalRub[k] = insts.reduce(function (s, inst) { return s + somaDe(valoresDe(inst.rubricas, k)); }, 0); });
      const modInsts = insts.map(function (inst, j) {
        const partes = {};
        RUB_COMITE.forEach(function (k) { partes[k] = somaDe(valoresDe(inst.rubricas, k)); });
        return { ies: String(inst.ies || ''), papel: inst.papel || '', total: instSeries[j].total, partes: partes, rubricas: inst.rubricas || [], presentes: RUB_COMITE.filter(function (k) { return partes[k] > 0; }) };
      }).sort(function (a, b) { return b.total - a.total; });
      const pctInsts = modInsts.map(function (i) { return pct(i.total, totalComite); });
      const maxInst = Math.max.apply(null, modInsts.map(function (i) { return i.total; }).concat([1]));
      function tabelaInst(inst) {
        return '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">' + esc(inst.ies + ': rubricas do Comitê Gestor por exercício, em reais') + '</caption>'
          + '<thead><tr><th scope="col">Exercício</th>' + inst.presentes.map(function (k) { return '<th scope="col">' + swatch(COR[k] || '#999999') + esc(curtoRubrica(k)) + '</th>'; }).join('')
          + '<th scope="col">Total</th></tr></thead><tbody>'
          + anos.map(function (a, i) {
            const vs = inst.presentes.map(function (k) { return valoresDe(inst.rubricas, k)[i]; });
            return '<tr><th scope="row">' + esc(a) + '</th>' + vs.map(function (v) { return '<td>' + esc(semRs(v)) + '</td>'; }).join('')
              + '<td>' + esc(semRs(vs.reduce(function (s, v) { return s + v; }, 0))) + '</td></tr>';
          }).join('')
          + '<tr class="orc-total"><th scope="row">Total</th>' + inst.presentes.map(function (k) { return '<td>' + esc(semRs(inst.partes[k])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(inst.presentes.reduce(function (s, k) { return s + inst.partes[k]; }, 0))) + '</td></tr>'
          + '</tbody></table></div>' + DICA_ROLAGEM + '<p class="orc-leitura">Valores em reais.</p>';
      }
      // O nome do botão: instituição, papel, rubricas, valor e parte do
      // Comitê; a barra empilhada é só desenho (a tabela que abre tem os valores).
      const linhasInst = modInsts.map(function (inst, idx) {
        const cor = corIes[inst.ies] || '#999999';
        return '<li class="orc-inst">'
          + '<button type="button" class="orc-inst-cab" aria-expanded="false" aria-controls="orc-inst-' + idx + '">'
          + '<span class="orc-inst-cor" style="background:' + esc(cor) + '" aria-hidden="true"></span>'
          + '<span class="orc-destino-txt"><span class="orc-destino-nome">' + esc(inst.ies) + (inst.papel === 'coordenadora' ? ' <i>coordenadora</i>' : '') + '</span>'
          + '<span class="orc-destino-meta">' + esc(inst.presentes.length ? inst.presentes.map(curtoRubrica).join(', ') : 'sem valor') + '</span></span>'
          + '<span class="orc-destino-val">' + esc(fmtCompacto(inst.total)) + '<small>' + esc(fmtPct(pctInsts[idx])) + ' do Comitê</small></span>'
          + CHEVRON
          + '<span class="orc-pilha" aria-hidden="true">'
          + inst.presentes.map(function (k) {
            return '<span class="orc-pilha-seg" style="width:' + pc(inst.partes[k], maxInst).toFixed(2) + '%;background:' + esc(COR[k] || '#999999') + '" title="' + esc(nomeRubrica(k) + ': ' + fmtCompacto(inst.partes[k])) + '"></span>';
          }).join('')
          + '</span>'
          + '</button>'
          + '<div class="orc-destino-corpo" id="orc-inst-' + idx + '" style="border-left-color:' + esc(cor) + '" hidden>' + (n ? tabelaInst(inst) : '<p class="orc-leitura">Sem valores por exercício.</p>') + '</div>'
          + '</li>';
      });
      // A medida: cada rubrica, quem a tem e em que período, agrupadas quando coincidem.
      const faixas = [];
      RUB_COMITE.forEach(function (k) {
        const quem = modInsts.filter(function (i) { return i.partes[k] > 0; }).map(function (i) { return i.ies; });
        const per = textoPeriodo(periodo(anos.map(function (_, i) { return insts.reduce(function (s, inst) { return s + valoresDe(inst.rubricas, k)[i]; }, 0); })));
        const quemTxt = quem.length === modInsts.length ? 'nas ' + extenso(modInsts.length, 'instituição', 'instituições', true) : 'só ' + (quem.length === 1 ? 'da ' : 'de ') + listar(quem);
        const igual = faixas.find(function (f) { return f.per === per && f.quem === quemTxt; });
        if (igual) igual.nomes.push(minuscula(nomeRubrica(k))); else faixas.push({ per: per, quem: quemTxt, nomes: [minuscula(nomeRubrica(k))] });
      });
      const primeira = modInsts[0];
      const associadas = modInsts.filter(function (i) { return i.papel !== 'coordenadora'; });
      const minAssoc = associadas.length ? Math.min.apply(null, associadas.map(function (i) { return i.total; })) : 0;
      const maxAssoc = associadas.length ? Math.max.apply(null, associadas.map(function (i) { return i.total; })) : 0;
      const comBolsa = modInsts.filter(function (i) { return i.partes.bolsas > 0; });
      const bolsasPrimeira = primeira.partes.bolsas || 0;
      cartaoComite = api.painel({
        id: 'orc-comite', classe: 'orc-cartao orc-c4', tag: 'Comitê Gestor', icone: icone('fi-rr-building'),
        titulo: 'Quem executa no Comitê Gestor?',
        medida: 'O orçamento do Comitê Gestor por instituição' + (faixas.length ? ': ' + faixas.map(function (f) { return listar(f.nomes) + ' ' + f.quem + (f.per ? ' (' + f.per + ')' : ''); }).join('; ') + '.' : '.'),
        // A legenda traz o total de cada rubrica no Comitê, ao lado do nome.
        corpo: (RUB_COMITE.length ? '<ul class="orc-legenda orc-legenda-totais" aria-label="Rubricas do Comitê Gestor, com o total de cada uma">' + RUB_COMITE.map(function (k) {
          return '<li>' + swatch(COR[k] || '#999999') + '<span>' + esc(nomeRubrica(k)) + '</span><b class="orc-leg-total">' + esc(fmtCompacto(totalRub[k])) + '</b></li>';
        }).join('') + '</ul>' : '')
          + '<ol class="orc-insts">' + linhasInst.join('') + '</ol>',
        destaque: {
          icone: 'fi-rr-flag', numero: fmtInt(pctInsts[0]), unidade: '%',
          texto: 'do Comitê Gestor fica com a ' + primeira.ies
            + (primeira.papel === 'coordenadora' ? ', a coordenadora' : '') + ': ' + fmtCompacto(primeira.total)
            + (bolsasPrimeira > 0
              ? (comBolsa.length === 1
                ? ', com todas as bolsas do Comitê' + (bolsasComite && num(bolsasComite.cotas) ? ' (' + plural(bolsasComite.cotas, 'cota', 'cotas') + ')' : '')
                : ', com ' + fmtCompacto(bolsasPrimeira) + ' em bolsas')
              : '')
            + '.' + (associadas.length ? ' ' + (associadas.length === 1 ? 'A associada tem' : 'As ' + extenso(associadas.length, 'associada tem', 'associadas têm', true))
              + (minAssoc === maxAssoc ? ' ' + fmtCompacto(minAssoc) : ' entre ' + fmtCompacto(minAssoc) + ' e ' + fmtCompacto(maxAssoc)) + (associadas.length === 1 ? '.' : ' cada.') : ''),
        },
        fonte: 'Rubricas do Comitê Gestor por instituição na proposta aprovada; toque numa instituição para ver os valores por exercício.',
      });
    }

    /* ---------- Monta e liga ---------- */
    raiz.innerHTML = (estiloTons ? '<style>' + estiloTons + '</style>' : '')
      + '<header class="orc-cab">'
      + '<h2 class="orc-cab-titulo">' + esc('Orçamento aprovado da Rede' + (periodoTxt ? ', ' + periodoTxt : '')) + '</h2>'
      + '</header>'
      + '<div class="orc-colunas">'
      + '<div class="orc-col orc-col-esq">' + cartaoQuanto + cartaoQuem + '</div>'
      + '<div class="orc-col orc-col-dir">' + cartaoQuando + cartaoComite + '</div>'
      + '</div>'
      + '<span id="orc-ppg-dica" hidden>Abre o orçamento do programa.</span>';

    /** As tabelas que rolam de lado (medidas só quando estão à vista): ganham
        a dica, a coluna Exercício fixa e viram região rolável pelo teclado,
        com o nome da legenda; as outras perdem tudo isso. A rolagem para
        sempre na borda de uma coluna (scroll-snap no CSS, com o recuo da
        coluna fixa medido aqui), e uma folga antes do Total faz o fim dela
        cair numa borda também: nenhum número para meio escondido sob a
        coluna fixa, com cara de inteiro. */
    function medirRolagem() {
      raiz.querySelectorAll('.orc-rolagem').forEach(function (caixa) {
        const det = caixa.closest('details');
        const aVista = caixa.offsetParent !== null && caixa.clientWidth > 0 && !(det && !det.open);
        // A folga velha sai antes da medida, ou a tabela pareceria rolar
        // depois de girar a tela.
        caixa.style.removeProperty('--orc-folga');
        const rola = aVista && caixa.scrollWidth > caixa.clientWidth + 1;
        caixa.classList.toggle('orc-rola', rola);
        if (rola) {
          const ths = caixa.querySelectorAll('thead th');
          const fixa = ths[0].offsetWidth;
          const fim = caixa.scrollWidth - caixa.clientWidth;
          caixa.style.setProperty('--orc-fixa', fixa + 'px');
          for (let i = 1; i < ths.length; i++) {
            const x = ths[i].offsetLeft - fixa;
            if (x >= fim) { caixa.style.setProperty('--orc-folga', (x - fim) + 'px'); break; }
          }
          const cap = caixa.querySelector('caption');
          caixa.setAttribute('tabindex', '0');
          caixa.setAttribute('role', 'region');
          caixa.setAttribute('aria-label', cap ? cap.textContent : 'Tabela');
        } else if (document.activeElement === caixa) {
          // A região com o foco deixou de rolar (o celular girou): ela segue
          // focável até o foco sair dela, para o foco não cair no body.
          if (!caixa._esperaSair) {
            caixa._esperaSair = true;
            caixa.addEventListener('blur', function () { caixa._esperaSair = false; medirRolagem(); }, { once: true, signal: controle.signal });
          }
        } else {
          caixa.removeAttribute('tabindex');
          caixa.removeAttribute('role');
          caixa.removeAttribute('aria-label');
        }
        const dica = caixa.nextElementSibling;
        if (dica && dica.classList.contains('orc-rolagem-dica')) dica.hidden = !rola;
      });
    }
    /** O percentual dentro de um segmento da faixa só aparece quando cabe;
        os quatro fatos vão a duas colunas quando o cartão é estreito. */
    function medirFaixa() {
      raiz.querySelectorAll('.orc-faixa-seg').forEach(function (seg) {
        const rot = seg.querySelector('.orc-faixa-rot');
        if (!rot) return;
        rot.hidden = false;
        rot.hidden = seg.clientWidth < rot.scrollWidth + 10;
      });
      const fatosEl = raiz.querySelector('.orc-fatos');
      if (fatosEl) fatosEl.classList.toggle('orc-fatos-2', fatosEl.clientWidth > 0 && fatosEl.clientWidth < 520);
    }

    // Um só ouvinte: abrir e fechar (temas, Comitê Gestor, instituições) e o PPG.
    raiz.addEventListener('click', function (ev) {
      const alvoPpg = ev.target.closest ? ev.target.closest('.orc-ppg-btn[data-ppg]') : null;
      if (alvoPpg && raiz.contains(alvoPpg)) {
        const p = ppgs[Number(alvoPpg.getAttribute('data-ppg'))];
        if (p && typeof api.abrirPopupPpg === 'function') api.abrirPopupPpg(r, p, alvoPpg);
        return;
      }
      const b = ev.target.closest ? ev.target.closest('button[aria-expanded][aria-controls]') : null;
      if (!b || !raiz.contains(b)) return;
      const alvo = document.getElementById(b.getAttribute('aria-controls'));
      const aberto = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', aberto ? 'false' : 'true');
      if (alvo) alvo.hidden = aberto;
      medirRolagem();
    }, comSinal);
    raiz.querySelectorAll('details').forEach(function (d) { d.addEventListener('toggle', medirRolagem, comSinal); });

    // Os gráficos na largura real da caixa, e de novo quando ela muda; a
    // legenda em HTML só quando o gráfico fica sem os rótulos à direita.
    const caixaGrafico = raiz.querySelector('#orc-grafico-caixa');
    const caixaAcum = raiz.querySelector('#orc-acum-caixa');
    const legendaEl = raiz.querySelector('#orc-legenda-grafico');
    let larguraAtual = 0;
    // A opção da prévia (?quando=) desenha na largura da caixa dela.
    const caixaOpcao = opcaoQuando ? raiz.querySelector('#orc-quando-opcao') : null;
    let larguraOpcao = 0;
    function redesenhar() {
      if (controle.signal.aborted) return;
      if (caixaGrafico) {
        const w = Math.max(280, Math.floor(caixaGrafico.clientWidth || 0)) || 560;
        if (w !== larguraAtual) {
          larguraAtual = w;
          const g = geometria(w);
          caixaGrafico.innerHTML = svgArea(g);
          if (caixaAcum) caixaAcum.innerHTML = svgAcum(g);
          if (legendaEl) legendaEl.hidden = g.comRotulos;
        }
      }
      if (caixaOpcao && typeof opcaoQuando.desenhar === 'function') {
        const w = Math.max(280, Math.floor(caixaOpcao.clientWidth || 0));
        if (w !== larguraOpcao) {
          larguraOpcao = w;
          try { opcaoQuando.desenhar(w, caixaOpcao); } catch (e) { console.error('[orçamento] a opção ?quando=' + opcaoQuando.chave + ' falhou ao desenhar.', e); }
        }
      }
      medirFaixa();
      medirRolagem();
    }
    redesenhar();
    // Quando a fonte da página termina de carregar, as larguras medidas mudam.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { medidas = {}; larguraAtual = 0; larguraOpcao = 0; redesenhar(); });
    }
    let agendado = false;
    function agendar() {
      if (agendado) return;
      agendado = true;
      window.requestAnimationFrame(function () { agendado = false; redesenhar(); });
    }
    if (typeof ResizeObserver === 'function') {
      ligacao.observador = new ResizeObserver(agendar);
      ligacao.observador.observe(raiz);
    } else {
      window.addEventListener('resize', agendar, comSinal);
    }
  };
})();
