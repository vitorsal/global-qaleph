/* ======================================================================
   abertura-orcamento.js: o orçamento aprovado da Rede na abertura pública,
   em /{rede}: a seção #secao-orcamento de /redes/index.html.

   O QUE DESENHA. Quatro cartões no idioma dos painéis da Rede em números
   (api.painel), um por pergunta:
     1. Orçamento da Rede             herói, quatro fatos, faixa por rubrica
     2. Distribuição por tema         temas e Comitê Gestor, com os PPGs
     3. Cronograma orçamentário       faixa de 100% por exercício e um bloco por ano
     4. Distribuição por instituição  barras por instituição, tabela por exercício
   (Os títulos eram perguntas, "Quanto a Rede tem?", "Para quem vai?",
   "Quando?" e "Quem executa no Comitê Gestor?", até 10/10/2026; os nomes
   de agora são pedido do gestor da rede. Os ids e as classes dos cartões,
   orc-quanto, orc-quem, orc-quando e orc-comite, guardam a pergunta.)
   O DOM segue a ordem das perguntas (1, 2, 3, 4) em toda largura. Abaixo de
   1500px os quatro cartões empilham numa coluna só (a de 900px dos painéis
   acima, de 900 a 1499px); a partir de 1500px, duas colunas independentes:
   1 e 2 à esquerda, 3 e 4 à direita. No cartão 2, o nome de um programa
   abre a caixa do PPG, que é de abertura.js (api.abrirPopupPpg).

   DE ONDE VEM O DADO. Tudo vem de `publico/resumo` (r), o documento público
   que a abertura inteira lê numa leitura só; nada é lido de coleção.
   Gráficos em SVG e CSS, sem biblioteca.

   QUEM CHAMA. abertura.js, em montarOrcamento:
   window.CGT_ABERTURA_ORCAMENTO(r, window.CGT_ABERTURA_API, raiz), com a
   raiz #orcamento-rede, que ganha aqui a classe orc-rede (todo o CSS, em
   abertura-orcamento.css, é escopado nela). O index.html carrega este
   arquivo antes do abertura.js, os dois com defer: a ordem se mantém, e a
   função já existe quando o init roda. Se ela faltar (o arquivo não veio)
   ou falhar, abertura.js tira a seção da página e o resto da abertura
   (mapa, painéis, logos) segue.

   HISTÓRIA. Escolhido na prévia local entre 05 e 07/10/2026. Das oito
   propostas julgadas (A a H), a versão final saiu da recomendação dos
   juízes: o esqueleto da D (os quatro cartões) com a fileira de fatos da G
   sob o número grande do cartão 1, que segue a tipografia do herói da A;
   revisada em 06/10/2026. O cartão 3 é a opção "cartões por exercício",
   que o gestor da rede escolheu em 07/10/2026 entre quatro (as outras e o
   gráfico de áreas empilhadas da E, que ele recusou, ficam no histórico do
   git, commit 706caba). As propostas que não foram escolhidas seguem em
   automacao/previa-painel/propostas (orcamento-<chave>.js e .css), e a
   prévia local as mostra no lugar desta seção com ?orcamento=chave.

   O CARTÃO 3. Uma faixa de 100% com o total aprovado dividido por
   exercício, a chave que nomeia o patamar (os exercícios a até 10% do
   maior) e a marca da metade do total (um traço de tinta com um triângulo
   em cima); abaixo, um bloco de números por exercício (valor, parte do
   total, temas e Comitê Gestor em texto, acumulado). Os blocos ficam numa
   fila só sempre que cabem (os cinco da GAIA cabem de 702px de caixa para
   cima, o que cobre toda a faixa de duas colunas); senão, na caixa larga,
   em filas de blocos com o mesmo número de colunas, e na estreita em
   linhas compactas, uma por exercício, todas com a mesma estrutura. No
   cartão, uma cor tem um sentido só: o acento da página no patamar, o
   cinza neutro nos outros anos (a tabela por exercício vai sem as amostras
   dos temas, que são do cartão 2). A faixa e os blocos são desenhados na
   largura real da caixa e redesenhados quando ela muda.

   AS CORES. Os temas usam uma RAMPA da cor da rede (r.cor_primaria): um
   tom por tema em OKLCH, na matiz da rede; o Comitê Gestor é cinza. A
   rampa sai das travas do validador do skill dataviz (ordinal:
   luminosidade monotônica, passo visível, extremo junto ao papel a 2:1
   dele, matiz única; vizinhos a ΔE 15 ou mais) e o número de cada selo lê
   4,5:1 sobre o tom, para qualquer cor de rede. Só na GAIA (#2E7D32) vale
   também que a rampa deixa de fora a própria cor da rede (lá ela é ainda a
   rubrica Missões e o acento da página) e o acento do tema escuro: com
   outra cor, um tom pode cair perto dela. As rubricas e as instituições
   seguem as cores já usadas na página. Percentuais inteiros por
   arredondamento comum, sem forçar a soma a 100; o mesmo fato tem o mesmo
   número em todo cartão.
   ====================================================================== */
(function () {
  'use strict';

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
  /** O tamanho dos rótulos da faixa (12px, o piso da seção): a estimativa
      de largura de medir() quando não há layout (aba oculta) parte dele, e
      as linhas de base da faixa (4,3, 8,7 e 15,5px) são as medidas da Inter
      nesse tamanho. */
  const FS = 12;
  /* A faixa de 100% do cartão 3 (Cronograma orçamentário). PATAMAR: os exercícios a até
     10% do maior. A altura é a da faixa por rubrica do cartão 1 (28px), para
     as duas faixas da seção terem o mesmo peso; a de duas linhas (o ano
     sobre o percentual) guarda 6px de cada lado do bloco de texto. Depois:
     o vão de papel entre segmentos, a largura mínima de um segmento (o ano
     de 0,1% ainda aparece), a folga do rótulo de cada lado dentro dele, o
     espaço entre o ano e "· 27%" (um tspan com dx, para a régua medir as
     duas partes), o alvo mínimo do ponteiro, o raio do fim do dado (só à
     direita), quanto a marca da metade passa da faixa (embaixo fica à
     vista; em cima, sob o triângulo), o espaço livre de cada lado dela, que
     nenhum rótulo invade, e o triângulo de tinta sobre a faixa (largura e
     altura), que acha a marca em qualquer tema: no escuro, o traço claro
     sobre o acento claro mal se vê (1,7:1), e o triângulo fica no papel. */
  const PATAMAR = 0.9;
  const FX_ALTURA = 28, FX_ALTURA2 = 38, FX_VAO = 2, FX_MIN = 3, FX_FOLGA = 3, FX_SEP = 4;
  const FX_ALVO = 24, FX_RAIO = 4, FX_MARCA = 4, FX_LIVRE = 3, FX_TRI_L = 9, FX_TRI_A = 6;
  /** Os números de cada exercício: os tamanhos do número, do maior ao
      menor, nos blocos (22px no máximo, o tamanho dos fatos do cartão 1,
      que têm o mesmo papel) e nas linhas; a largura máxima de um bloco (com
      poucos anos, o rótulo e o valor da composição não vão de um lado ao
      outro do cartão); o vão entre blocos que se aceita para todos caberem
      numa fila; o vão mínimo entre o rótulo e o valor da composição (o
      mesmo do CSS); e o prefixo do ponto entre a parte e o acumulado nas
      linhas (o mesmo do CSS). */
  const TAMANHOS = [22, 20, 18], TAMANHOS_LINHA = [20, 18], BLOCO_MAX = 220;
  const VAO_JUSTO = 8, COMP_VAO = 6, INFO_SEP = 14;

  function icone(nome) { return '<i class="fi ' + nome + '" aria-hidden="true"></i>'; }

  /* A faixa de capítulo: o cabeçalho de cada cartão (etiqueta, ícone e
     título, que api.painel monta) vira uma faixa no acento, com o ícone num
     disco à esquerda e a etiqueta sobre o título à direita; a medida fica
     abaixo, no papel (CSS em abertura-orcamento.css, ".orc-cab-faixa").
     Escolhida pelo gestor da rede em 11/10/2026 entre cinco propostas de
     título (automacao/previa-painel/propostas/titulos-*.js; esta era a B),
     com os glifos da proposta A de ícones (icones-*.js): bolsa com cifrão,
     pizza, pilha de calendários, cúpula com colunas. É feito DEPOIS do
     innerHTML, sobre a marcação que painel() já montou, para os três painéis
     "A Rede em números" (o mesmo painel(), em abertura.js) não mudarem. O h3
     segue sendo o h3, com o texto; etiqueta e medida seguem no DOM, legíveis.
     Idempotente: um cabeçalho que já tem a faixa fica como está. */
  function envolverCabecalhos(raiz) {
    raiz.querySelectorAll('.ab-painel-cab').forEach(function (cab) {
      if (cab.querySelector('.orc-cab-faixa')) return;
      const tag = cab.querySelector('.ab-painel-tag');
      const h3 = cab.querySelector('.ab-painel-titulo');
      if (!h3) return;
      const faixa = document.createElement('div');
      faixa.className = 'orc-cab-faixa';
      // Sem ícone, sem disco: um disco vazio seria só uma mancha.
      const ic = tag ? tag.querySelector('i, svg') : null;
      if (ic) {
        const disco = document.createElement('span');
        disco.className = 'orc-cab-disco';
        disco.setAttribute('aria-hidden', 'true');
        disco.appendChild(ic);
        faixa.appendChild(disco);
      }
      const texto = document.createElement('div');
      texto.className = 'orc-cab-texto';
      if (tag) texto.appendChild(tag);
      texto.appendChild(h3);
      faixa.appendChild(texto);
      cab.insertBefore(faixa, cab.firstChild);
    });
  }
  /** Um retângulo com só os cantos da direita arredondados (o fim do dado). */
  function caminho(x, y, w, h, r) {
    const f = function (v) { return (Math.round(v * 10) / 10).toString(); };
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (!r) return 'M' + f(x) + ' ' + f(y) + 'H' + f(x + w) + 'V' + f(y + h) + 'H' + f(x) + 'Z';
    return 'M' + f(x) + ' ' + f(y) + 'H' + f(x + w - r)
      + 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(x + w) + ' ' + f(y + r)
      + 'V' + f(y + h - r)
      + 'A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(x + w - r) + ' ' + f(y + h)
      + 'H' + f(x) + 'Z';
  }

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
  /** Uma cor lida do estilo computado ("#2E7D32", "#abc" ou "rgb(46, 125,
      50)") em hex de seis dígitos; '' quando não lê. */
  function hexDeCss(s) {
    s = String(s || '').trim();
    let m = /^#([0-9a-f]{3})$/i.exec(s);
    if (m) return '#' + m[1].split('').map(function (h) { return h + h; }).join('');
    if (hexValido(s)) return s.charAt(0) === '#' ? s : '#' + s;
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
    return m ? hexDe([Number(m[1]), Number(m[2]), Number(m[3])]) : '';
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

  /** O nome do tema encurtado para rótulo: "Equidade", "Ciência e Inovação". */
  function nomeCurto(nome) {
    let s = String(nome || '').split(',')[0].split(' para ')[0].trim();
    if (s.length > 22) s = s.split(' e ')[0].trim();
    return s;
  }

  /** A seção inteira: r = publico/resumo, api = window.CGT_ABERTURA_API
      (abertura.js) e raiz = #orcamento-rede. */
  window.CGT_ABERTURA_ORCAMENTO = function (r, api, raiz) {
    const esc = api.esc, num = api.num, fmtMoeda = api.fmtMoeda, fmtCompacto = api.fmtCompacto;
    const fmtInt = api.fmtInt, plural = api.plural, linhaRubrica = api.linhaRubrica, corNota = api.corNota;
    const COR = api.COR_RUBRICA || {};
    r = r || {};

    // Uma montagem por raiz: se a função rodar de novo na mesma raiz, a
    // anterior perde os ouvintes (o AbortController guardado nela) e o
    // observador de tamanho, e nada responde em dobro.
    const antes = raiz._orcRede;
    if (antes) {
      if (antes.controle) antes.controle.abort();
      if (antes.observador) antes.observador.disconnect();
    }
    const controle = new AbortController();
    const ligacao = { controle: controle, observador: null };
    raiz._orcRede = ligacao;
    const comSinal = { signal: controle.signal };
    raiz.classList.add('orc-rede');

    /* ---------- Formatação ---------- */
    function pc(parte, todo) { return num(todo) ? (num(parte) / num(todo)) * 100 : 0; }
    /** Percentual inteiro por arredondamento comum (43,4 dá 43), sem forçar
        a soma a 100; nunca fora de 0 a 100. */
    function pct(parte, todo) { return Math.max(0, Math.min(100, Math.round(pc(parte, todo)))); }
    function fmtPct(p) { return fmtInt(p) + '%'; }
    /** "1.114.861,03": o valor sem o R$, para as tabelas (a legenda diz que é em reais). */
    function semRs(v) { return fmtMoeda(v).replace('R$ ', ''); }
    /** O compacto em duas partes, para o número grande do destaque: "R$ 15,16" e " mi". */
    function partesCompacto(v) {
      const s = fmtCompacto(v);
      const m = /^(.*?)\s(mi|mil)$/.exec(s);
      return m ? { numero: m[1], unidade: ' ' + m[2] } : { numero: s, unidade: '' };
    }
    function swatch(cor) { return '<span class="orc-sw" style="background:' + esc(cor) + '" aria-hidden="true"></span>'; }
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
        estiloTons += '.orc-rede .orc-tom-' + k + '{--tom:var(--orc-t' + k + '-claro);--tom-ink:var(--orc-t' + k + '-claro-ink)}'
          + 'html.darkmode .orc-rede .orc-tom-' + k + '{--tom:var(--orc-t' + k + '-escuro);--tom-ink:var(--orc-t' + k + '-escuro-ink)}';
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
        curto: numero + '. ' + nomeCurto(nome),
        total: st.total, valores: st.valores,
        ppgs: doTema, nIes: Object.keys(nIes).length, bolsas: grupo('tema-' + numero),
      };
    });
    const cgPorAno = anos.map(function (_, i) { return instSeries.reduce(function (s, x) { return s + x.valores[i]; }, 0); });

    // As séries das colunas da tabela por exercício: os temas e, se houver,
    // o Comitê Gestor (o nome da coluna e os valores por exercício).
    const series = modTemas.map(function (m) { return { curto: m.curto, valores: m.valores }; });
    const cgSerie = temComite ? { curto: 'Comitê Gestor', valores: cgPorAno } : null;
    const legendaSeries = cgSerie ? series.concat([cgSerie]) : series;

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
          id: 'orc-quanto', classe: 'orc-cartao orc-c1', tag: 'Total', icone: icone('fi-rr-sack-dollar'), titulo: 'Orçamento da Rede',
          medida: 'O total da proposta e a parte de cada rubrica.',
          corpo: '<p class="orc-leitura">Os valores do orçamento da Rede ainda não foram publicados.</p>',
          destaque: null, fonte: 'Proposta da Rede no Edital CAPES-Global.edu.',
        }) + '</div></div>';
      envolverCabecalhos(raiz);
      return;
    }

    // Por exercício: temas, Comitê, total e acumulado.
    const porAno = anos.map(function (a, i) {
      const doTemas = modTemas.reduce(function (s, m) { return s + m.valores[i]; }, 0);
      const cg = cgSerie ? cgPorAno[i] : 0;
      return { ano: a, i: i, temas: doTemas, cg: cg, total: doTemas + cg, acumulado: 0 };
    });
    porAno.forEach(function (o, i) { o.acumulado = (i ? porAno[i - 1].acumulado : 0) + o.total; });
    const maxAno = Math.max.apply(null, porAno.map(function (o) { return o.total; }).concat([0]));
    const iMax = maxAno > 0 ? porAno.findIndex(function (o) { return o.total === maxAno; }) : -1;
    const acumFinal = n ? porAno[n - 1].acumulado : 0;
    const pctAnos = porAno.map(function (o) { return pct(o.total, total); });

    // Os percentuais, um por fato: rubricas sobre a soma das rubricas (a faixa
    // é a composição delas); temas e Comitê sobre o total da seção.
    const pctRubricas = rubricas.map(function (x) { return pct(x.total, somaRub); });
    const pctTemas = pct(totalTemas, total);
    const pctComite = cgSerie ? pct(totalComite, total) : 0;
    const destinosVals = modTemas.map(function (m) { return m.total; }).concat(cgSerie ? [totalComite] : []);

    /* ============================================================
     * 1. Orçamento da Rede.  Herói (A), fatos (G), faixa por rubrica.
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
      id: 'orc-quanto', classe: 'orc-cartao orc-c1', tag: 'Total', icone: icone('fi-rr-sack-dollar'),
      titulo: 'Orçamento da Rede',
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
     * 2. Distribuição por tema.  Temas e Comitê Gestor, com os PPGs de cada tema.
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
    // as instituições estão no cartão "Distribuição por instituição".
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
      id: 'orc-quem', classe: 'orc-cartao orc-c2', tag: 'Temas e Comitê Gestor', icone: icone('fi-rr-chart-pie'),
      titulo: 'Distribuição por tema',
      medida: 'O orçamento entre ' + (modTemas.length ? 'os ' + extenso(modTemas.length, 'tema', 'temas') + ' de pesquisa' : 'os temas') + (cgSerie ? ' e o Comitê Gestor' : '') + '. '
        // Curta de propósito: no celular ela é a linha mais longa do cabeçalho
        // (com o texto antigo dava cinco linhas a 340px).
        + 'Toque num tema para ver os programas, por instituição; o nome do programa abre o orçamento dele.',
      corpo: corpoQuem,
      destaque: destaqueQuem,
      fonte: 'Valores por tema da proposta aprovada. Orçamento por programa: ' + fontePpg + '; o teto que vale é o do tema.',
    });

    /* ============================================================
     * 3. Quando?  A faixa de 100% por exercício, com o patamar e a
     *    metade do total, e os números de cada exercício.
     * ============================================================ */
    // Duas peças sem eixo nem linha entre anos (a opção "cartões por
    // exercício", escolhida pelo gestor da rede em 07/10/2026 no lugar das
    // áreas empilhadas, que ligavam exercícios discretos com rampas):
    //   1. a faixa de 100%: o total aprovado dividido por exercício, cada
    //      segmento na largura da parte do ano, com "2027 · 27%" dentro
    //      quando cabe; a chave nomeia o patamar e uma marca fina diz onde o
    //      acumulado chega à metade do total;
    //   2. um bloco por exercício (lista ul/li, não botões): o ano, o valor,
    //      a parte do total, a composição em texto, o acumulado e, no ano só
    //      do Comitê Gestor, um selo.
    // Uma cor, um sentido: o acento da página só no patamar e o cinza neutro
    // nos outros anos, na faixa e no filete de cada bloco. A composição vai
    // em texto: uma barra no tom do tema 1 faria a cor dizer outra coisa no
    // mesmo cartão. O ponteiro num ano (segmento ou bloco) acende o outro e
    // apaga os demais segmentos.
    const somaAnos = porAno.reduce(function (s, o) { return s + Math.max(0, o.total); }, 0);
    const comValor = porAno.filter(function (o) { return o.total > 0; }).length;
    // O patamar: os exercícios a até 10% do maior (na GAIA, 2027 a 2029, 79%
    // do total), vizinhos dele ou não: com um ano zerado entre dois quase
    // iguais, o acento só no maior faria um parecer bem maior que o outro. A
    // chave sobre a faixa, que o nomeia, só aparece quando ele é contínuo.
    // Nada é destacado quando ele cobre todos os exercícios com valor: aí o
    // orçamento é plano e não há o que separar.
    const patamar = (function () {
      if (n < 2 || !(maxAno > 0)) return null;
      const altos = porAno.filter(function (o) { return o.total >= maxAno * PATAMAR; }).map(function (o) { return o.i; });
      if (!altos.length || altos.length >= comValor) return null;
      const a = altos[0], b = altos[altos.length - 1];
      const soma = altos.reduce(function (s, i) { return s + porAno[i].total; }, 0);
      return { altos: altos, a: a, b: b, n: altos.length, contiguo: b - a + 1 === altos.length, soma: soma, pct: pct(soma, total) };
    })();
    function noPatamar(i) { return !!patamar && patamar.altos.indexOf(i) >= 0; }
    const anosPatamar = !patamar ? ''
      : patamar.contiguo ? (patamar.n > 1 ? anos[patamar.a] + ' a ' + anos[patamar.b] : String(anos[patamar.a]))
        : listar(patamar.altos.map(function (i) { return String(anos[i]); }));
    const margemPatamar = Math.round((1 - PATAMAR) * 100) + '%';

    // Uma unidade só para os números do cartão, a do maior exercício: "mi" a
    // partir de um milhão, "mil" a partir de mil, reais abaixo disso, sempre
    // com duas casas ("0,20 mi", nunca "201 mil" ao lado de "1,54 mi"); o
    // zero é "0". As partes de um ano nunca passam do total dele, então o
    // maior exercício decide a unidade de todos os valores escritos. A
    // escolha olha o valor já arredondado: R$ 999.999,96 daria "1.000,00
    // mil" e sobe para "1,00 mi" (o mesmo entre reais e mil).
    const UNIDADE = Math.round(maxAno / 10) >= 100000 ? { div: 1e6, rot: 'mi' }
      : Math.round(maxAno * 100) >= 100000 ? { div: 1e3, rot: 'mil' } : { div: 1, rot: '' };
    /** "16,62", "0,20", "<0,01" (o valor que as duas casas zerariam) ou "0". */
    function numeroEx(v) {
      v = num(v);
      if (!v) return '0';
      const q = v / UNIDADE.div;
      if (q > 0 && q < 0.005) return '<0,01';
      return q.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    /** O número com a unidade, "16,62 mi"; o zero fica "0". */
    function textoEx(v) { const s = numeroEx(v); return s === '0' || !UNIDADE.rot ? s : s + ' ' + UNIDADE.rot; }

    // A composição de cada ano, em duas linhas de texto (rótulo na tinta
    // secundária, valor na principal): os temas e o Comitê Gestor, só quando
    // a rede tem os dois. Com um destino só, a linha repetiria o valor do ano.
    const partesAno = [];
    if (modTemas.length) partesAno.push({ nome: modTemas.length > 1 ? 'Temas' : 'Tema', de: function (o) { return o.temas; } });
    if (cgSerie) partesAno.push({ nome: 'Comitê Gestor', de: function (o) { return o.cg; } });
    const comPartes = partesAno.length >= 2;
    /** O único selo dos blocos: o exercício com valor em que só o Comitê
        Gestor tem valor, numa rede que tem temas. */
    function soComiteNoAno(o) { return modTemas.length > 0 && !!cgSerie && o.total > 0 && !(o.temas > 0); }
    /** Um percentual escrito sem enganar nas pontas: o que o arredondamento
        levaria a 0% sem ser zero fica "<1%" (o ano não parece vazio); o que
        levaria a 100% sem ser o todo, ">99%" (o acumulado não parece fechado
        antes do último ano). */
    function pctPonta(p, parte, todo) {
      if (p === 0 && parte > 0) return '<1%';
      if (p === 100 && parte < todo - 0.005) return '>99%';
      return fmtPct(p);
    }
    /** O mesmo percentual numa frase (o destaque e a descrição da faixa
        para o leitor de tela): "menos de 1%", "mais de 99%". */
    function pctFrase(t) { return t.charAt(0) === '<' ? 'menos de ' + t.slice(1) : t.charAt(0) === '>' ? 'mais de ' + t.slice(1) : t; }
    /** A parte do patamar no total, escrita como a dos blocos: quando os
        anos de fora somam menos de 0,5%, a chave diz ">99%", não "100%". */
    const pctPatamarTxt = patamar ? pctPonta(patamar.pct, patamar.soma, total) : '';
    /** A parte do exercício no total ("27%") e o acumulado ao fim dele, sobre
        o total da seção, como na tabela e no destaque. */
    function pctTxt(o) { return pctPonta(pctAnos[o.i], o.total, total); }
    function pctAcumTxt(o) { return pctPonta(pct(o.acumulado, acumFinal), o.acumulado, acumFinal); }
    /** A dica de um exercício (segmento da faixa e bloco): os valores exatos. */
    function dicaAno(o) {
      const linhas = [String(o.ano), fmtMoeda(o.total) + ', ' + pctTxt(o) + ' do total'];
      if (comPartes) partesAno.forEach(function (p) { linhas.push(p.nome + ': ' + fmtMoeda(p.de(o))); });
      if (n > 1) linhas.push('Acumulado: ' + fmtMoeda(o.acumulado) + ' (' + pctAcumTxt(o) + ')');
      return linhas.join('|');
    }
    function f1(v) { return v.toFixed(1); }

    /* ---------- 3.1 A faixa de 100% ---------- */
    function faixaExercicios(W) {
      const com = porAno.filter(function (o) { return o.total > 0; });
      const k = com.length;
      if (k < 2 || !(somaAnos > 0)) return '';
      // As larguras: a parte de cada ano no que sobra dos vãos de papel; o
      // ano minúsculo fica com a largura mínima e os outros repartem o resto.
      const disp = W - FX_VAO * (k - 1);
      const minimo = com.map(function (o) { return disp * o.total / somaAnos < FX_MIN; });
      const fixo = minimo.filter(Boolean).length * FX_MIN;
      const somaLivre = com.reduce(function (s, o, j) { return s + (minimo[j] ? 0 : o.total); }, 0);
      let x = 0, ac = 0;
      const segs = com.map(function (o, j) {
        const w = minimo[j] ? FX_MIN : (disp - fixo) * o.total / (somaLivre || 1);
        const s = { o: o, i: o.i, x: x, w: w, de: ac, ate: ac + o.total, acento: noPatamar(o.i) };
        x += w + FX_VAO;
        ac += o.total;
        return s;
      });
      // A metade do total. O eixo da faixa é a parte acumulada do total, e
      // cada segmento é linear dentro da sua parte: a marca fica no x exato
      // em que o acumulado chega a 50%, com os vãos e a largura mínima já na
      // conta. Caindo no fim exato de um ano, fica no meio do vão seguinte.
      const metade = somaAnos / 2;
      const sM = segs.find(function (s) { return s.ate >= metade - 0.005; }) || segs[k - 1];
      const tx = Math.abs(sM.ate - metade) <= 0.005 && sM !== segs[k - 1]
        ? sM.x + sM.w + FX_VAO / 2
        : sM.x + sM.w * Math.max(0, Math.min(1, (metade - sM.de) / ((sM.ate - sM.de) || 1)));

      /** O centro do rótulo de largura w no segmento: o meio dele quando
          cabe com folga dos dois lados; no segmento que a marca corta, o
          ponto mais perto do meio num dos lados dela (o texto nunca cruza a
          marca); null quando não cabe. */
      function centroRotulo(s, w) {
        const meio = s.x + s.w / 2;
        let melhor = null;
        s.lados.forEach(function (l) {
          const a = l[0] + FX_FOLGA + w / 2, b = l[1] - FX_FOLGA - w / 2;
          if (a > b) return;
          const c = Math.max(a, Math.min(b, meio));
          if (melhor === null || Math.abs(c - meio) < Math.abs(melhor - meio)) melhor = c;
        });
        return melhor;
      }
      // O rótulo "2027 · 27%" numa linha, dentro do segmento quando cabe. Se
      // um segmento não o comporta numa linha mas comporta o ano sobre o
      // percentual, a faixa inteira passa a duas linhas (mais alta); o que
      // nem assim cabe (o ano de 2%) vai para baixo da faixa, numa linha.
      segs.forEach(function (s) {
        s.ano = String(s.o.ano);
        s.pctSo = pctTxt(s.o);
        s.pct = '· ' + s.pctSo;
        s.wAno = medir(s.ano, 'orc-ex-seg-ano');
        s.wRot = s.wAno + FX_SEP + medir(s.pct, 'orc-ex-seg-pct');
        s.wRot2 = Math.max(s.wAno, medir(s.pctSo, 'orc-ex-seg-pct'));
        s.lados = tx > s.x + 0.5 && tx < s.x + s.w - 0.5
          ? [[s.x, tx - FX_LIVRE], [tx + FX_LIVRE, s.x + s.w]]
          : [[s.x, s.x + s.w]];
        s.c1 = centroRotulo(s, s.wRot);
        s.c2 = centroRotulo(s, s.wRot2);
      });
      const duas = segs.some(function (s) { return s.c1 === null && s.c2 !== null; });
      segs.forEach(function (s) { s.cx = duas ? s.c2 : s.c1; s.dentro = s.cx !== null; });
      const alt = duas ? FX_ALTURA2 : FX_ALTURA;
      // Os de fora: sob o segmento, numa linha só. Um rótulo que tocaria
      // outro não desce em escada (longe do segmento, ele vira ruído): fica
      // sem rótulo na faixa, e o valor dele segue no bloco do ano, na dica e
      // na tabela.
      const fora = [];
      segs.filter(function (s) { return !s.dentro; }).forEach(function (s) {
        const x1 = Math.max(1, Math.min(W - 1 - s.wRot, s.x + s.w / 2 - s.wRot / 2));
        if (fora.some(function (q) { return x1 < q.x2 + 12 && x1 + s.wRot > q.x1 - 12; })) { s.semRotulo = true; return; }
        fora.push({ x1: x1, x2: x1 + s.wRot });
        s.foraX = x1;
      });
      // A chave do patamar sobre a faixa, quando ele junta dois anos ou mais
      // em seguida (uma chave sobre anos salteados abraçaria o ano de fora):
      // o rótulo mais completo que cabe no vão dela, com as pernas dos dois
      // lados; senão o mais curto, centrado e preso à faixa. A geometria sai
      // antes do desenho: o rótulo da marca da metade foge dela.
      let chave = null;
      if (patamar && patamar.n >= 2 && patamar.contiguo) {
        const sa = segs.find(function (s) { return s.i === patamar.a; });
        const sb = segs.find(function (s) { return s.i === patamar.b; });
        const x1 = sa.x, x2 = sb.x + sb.w;
        const resto = [
          '· R$ ' + textoEx(patamar.soma) + ' · ' + pctPatamarTxt + ' do total',
          '· ' + pctPatamarTxt + ' do total',
          '· ' + pctPatamarTxt,
        ];
        const wFaixa = medir(anosPatamar, 'orc-ex-seg-ano');
        let escolha = null;
        for (let j = 0; j < resto.length; j++) {
          const w = wFaixa + FX_SEP + medir(resto[j], 'orc-ex-seg-pct');
          if (w + 2 * 22 <= x2 - x1) { escolha = { t: resto[j], w: w }; break; }
        }
        if (!escolha) {
          const t = resto[resto.length - 1];
          escolha = { t: t, w: wFaixa + FX_SEP + medir(t, 'orc-ex-seg-pct') };
        }
        const tx1 = Math.max(1, Math.min(W - 1 - escolha.w, (x1 + x2) / 2 - escolha.w / 2));
        const tx2 = tx1 + escolha.w;
        // Cada perna desce da ponta do patamar até a faixa, quando sobra vão
        // entre ela e o rótulo.
        const pernas = [];
        if (tx1 - 8 - x1 > 6) pernas.push({ x: x1 + 0.5, ate: tx1 - 8 });
        if (x2 - tx2 - 8 > 6) pernas.push({ x: x2 - 0.5, ate: tx2 + 8 });
        chave = { x1: x1, x2: x2, tx1: tx1, tx2: tx2, t: escolha.t, pernas: pernas };
      }
      // O rótulo da marca, "metade do total": na linha de baixo, sob a marca
      // (centrado), logo à direita ou à esquerda dela; se um rótulo de ano
      // de fora ocupa esse lugar, em cima da faixa, ao lado do triângulo,
      // longe do texto e das pernas da chave. Sem lugar livre, só a marca
      // fica (a dica dela segue dizendo o valor e o ano).
      const wMet = medir('metade do total', 'orc-ex-metade-txt');
      const meiaTri = FX_TRI_L / 2;
      let metX = null, metAcima = false;
      function cabeNaFaixa(x1) { return x1 >= 1 && x1 + wMet <= W - 1; }
      [tx - wMet / 2, tx + 6, tx - 6 - wMet].some(function (c, j) {
        const x1 = j ? c : Math.max(1, Math.min(W - 1 - wMet, c));
        if (!cabeNaFaixa(x1)) return false;
        if (fora.some(function (q) { return x1 < q.x2 + 10 && x1 + wMet > q.x1 - 10; })) return false;
        metX = x1;
        return true;
      });
      if (metX === null) {
        [tx + meiaTri + 4, tx - meiaTri - 4 - wMet].some(function (x1) {
          if (!cabeNaFaixa(x1)) return false;
          if (chave && x1 < chave.tx2 + 10 && x1 + wMet > chave.tx1 - 10) return false;
          if (chave && chave.pernas.some(function (p) { return p.x > x1 - 6 && p.x < x1 + wMet + 6; })) return false;
          metX = x1;
          metAcima = true;
          return true;
        });
      }
      // A faixa desce o bastante para o que fica em cima dela: a chave (o
      // rótulo a 13px e, abaixo dele, o triângulo da marca), o rótulo da
      // marca, ou só o triângulo.
      const yS = chave ? 26 : metAcima ? 17 : FX_TRI_A + 2;
      const yB = yS + alt;
      const yFora = yB + 16;
      const H = fora.length || (metX !== null && !metAcima) ? yFora + 4 : yB + FX_MARCA + 1;
      // As linhas de base que centram o texto de 12px (altura de maiúscula
      // de 8,7px): uma linha; ou duas, a 15,5px uma da outra (a caixa de uma
      // linha do Inter tem 14,5px: as duas não se tocam).
      const yMeio = yS + alt / 2 + 4.3;
      const y1 = yS + (alt - 24.2) / 2 + 8.7, y2 = y1 + 15.5;

      function rotulo(s, x, y, classe, ancora) {
        return '<text class="orc-ex-rot ' + classe + '" x="' + f1(x) + '" y="' + f1(y) + '"' + (ancora ? ' text-anchor="' + ancora + '"' : '') + '>'
          + '<tspan class="orc-ex-seg-ano">' + esc(s.ano) + '</tspan>'
          + '<tspan class="orc-ex-seg-pct" dx="' + FX_SEP + '">' + esc(s.pct) + '</tspan></text>';
      }
      function rotulo2(s, classe) {
        const cx = f1(s.cx);
        return '<text class="orc-ex-rot ' + classe + '" text-anchor="middle">'
          + '<tspan class="orc-ex-seg-ano" x="' + cx + '" y="' + f1(y1) + '">' + esc(s.ano) + '</tspan>'
          + '<tspan class="orc-ex-seg-pct" x="' + cx + '" y="' + f1(y2) + '">' + esc(s.pctSo) + '</tspan></text>';
      }
      function segmentoSvg(s) {
        const raio = s === segs[k - 1] ? FX_RAIO : 0;
        let g = '<g class="orc-ex-seg-g' + (s.acento ? ' orc-ex-seg-g-acento' : '') + '" data-ano="' + s.i + '" data-dica="' + esc(dicaAno(s.o)) + '">'
          + '<path class="orc-ex-seg ' + (s.acento ? 'orc-ex-seg-acento' : 'orc-ex-seg-neutro') + '" d="' + caminho(s.x, yS, s.w, alt, raio) + '"></path>';
        // O fio de 1px por dentro do cinza: a borda dele lê contra o papel.
        if (!s.acento && s.w > 2) g += '<path class="orc-ex-fio" d="' + caminho(s.x + 0.5, yS + 0.5, s.w - 1, alt - 1, Math.max(0, raio - 0.5)) + '"></path>';
        const classeTinta = s.acento ? 'orc-ex-rot-acento' : 'orc-ex-rot-neutro';
        if (s.dentro) {
          g += duas ? rotulo2(s, classeTinta) : rotulo(s, s.cx, yMeio, classeTinta, 'middle');
        } else if (!s.semRotulo) {
          g += rotulo(s, s.foraX, yFora, 'orc-ex-rot-fora', '');
        }
        // O alvo do ponteiro: o segmento ou, no ano estreito, uma janela de
        // 24px centrada nele e empurrada para dentro da faixa na ponta (o
        // ano de 2% colado na borda ganha os 24px inteiros); e o rótulo de
        // fora, quando há.
        const lAlvo = Math.max(FX_ALVO, s.w);
        const ax1 = Math.min(Math.max(0, s.x + s.w / 2 - lAlvo / 2), W - lAlvo);
        g += '<rect class="orc-ex-alvo" x="' + f1(ax1) + '" y="' + f1(yS) + '" width="' + f1(lAlvo) + '" height="' + alt + '"></rect>';
        if (!s.dentro && !s.semRotulo) {
          g += '<rect class="orc-ex-alvo" x="' + f1(s.foraX - 2) + '" y="' + f1(yFora - 14) + '" width="' + f1(s.wRot + 4) + '" height="18"></rect>';
        }
        return g + '</g>';
      }
      // Os largos primeiro: o estreito vem por cima e o alvo alargado dele vale.
      let corpo = segs.slice().sort(function (a, b) { return b.w - a.w; }).map(segmentoSvg).join('');

      // O triângulo da marca: a ponta a 1px da faixa, a base 6px acima.
      const yPonta = yS - 1, yBase = yPonta - FX_TRI_A;
      if (chave) {
        const yL = 13, yLinha = 8.5, yPe = yS - 3;
        // A perna que cairia junto da marca (a metade no começo ou no fim
        // exato do patamar) para acima do triângulo, com um respiro: as duas
        // não se fundem numa linha só, que leria como limite de ano.
        const yPeJunto = yBase - 3;
        let g = '<g class="orc-ex-patamar" data-dica="' + esc(anosPatamar + '|' + fmtMoeda(patamar.soma) + ', ' + pctPatamarTxt + ' do total|Os exercícios a até ' + margemPatamar + ' do maior') + '">';
        chave.pernas.forEach(function (p) {
          const fim = Math.abs(p.x - tx) < meiaTri + 3 ? yPeJunto : yPe;
          g += '<path class="orc-ex-patamar-linha" d="M' + f1(p.x) + ' ' + fim + 'V' + yLinha + 'H' + f1(p.ate) + '"></path>';
        });
        g += '<text class="orc-ex-patamar-txt" x="' + f1(chave.tx1) + '" y="' + yL + '">'
          + '<tspan class="orc-ex-seg-ano">' + esc(anosPatamar) + '</tspan>'
          + '<tspan class="orc-ex-seg-pct" dx="' + FX_SEP + '">' + esc(chave.t) + '</tspan></text>';
        const hx1 = Math.min(chave.x1, chave.tx1), hx2 = Math.max(chave.x2, chave.tx2);
        g += '<rect class="orc-ex-alvo" x="' + f1(hx1) + '" y="0" width="' + f1(hx2 - hx1) + '" height="' + (yS - 2) + '"></rect></g>';
        corpo += g;
      }

      // A marca da metade, por cima de tudo: um traço de tinta que passa da
      // faixa embaixo e, em cima, o triângulo de tinta. Um limite de
      // segmento é só o vão de papel, sem tinta e dentro da faixa; um halo
      // de papel em volta do traço partiria o segmento em dois e o faria ler
      // como limite. O triângulo fica no papel, onde a tinta lê a mais de
      // 13:1 nos dois temas. O alvo do ponteiro tem 24px de largura e vai do
      // triângulo à ponta de baixo.
      const yMet = metAcima ? yS - 3 : yFora;
      let gm = '<g class="orc-ex-metade" data-dica="' + esc('Metade do total|R$ ' + textoEx(metade) + '|alcançada em ' + sM.o.ano) + '">'
        + '<line class="orc-ex-metade-linha" x1="' + f1(tx) + '" x2="' + f1(tx) + '" y1="' + (yS - FX_MARCA) + '" y2="' + (yB + FX_MARCA) + '"></line>'
        + '<path class="orc-ex-metade-ponta" d="M' + f1(tx - meiaTri) + ' ' + yBase + 'H' + f1(tx + meiaTri) + 'L' + f1(tx) + ' ' + yPonta + 'Z"></path>';
      if (metX !== null) gm += '<text class="orc-ex-metade-txt" x="' + f1(metX) + '" y="' + yMet + '">metade do total</text>';
      const mx1 = Math.max(0, tx - FX_ALVO / 2), mx2 = Math.min(W, tx + FX_ALVO / 2);
      gm += '<rect class="orc-ex-alvo" x="' + f1(mx1) + '" y="' + yBase + '" width="' + f1(mx2 - mx1) + '" height="' + (yB + FX_MARCA - yBase) + '"></rect>';
      if (metX !== null) gm += '<rect class="orc-ex-alvo" x="' + f1(metX - 2) + '" y="' + (yMet - 14) + '" width="' + f1(wMet + 4) + '" height="18"></rect>';
      corpo += gm + '</g>';

      const descricao = 'Parte de cada exercício no total de R$ ' + textoEx(somaAnos) + ': '
        + com.map(function (o) { return o.ano + ', R$ ' + textoEx(o.total) + ' (' + pctFrase(pctTxt(o)) + ')'; }).join('; ')
        + (patamar ? '. Em destaque, ' + anosPatamar + ', com ' + pctFrase(pctPatamarTxt) + ' do total' : '')
        + '. O acumulado chega à metade do total em ' + sM.o.ano + '.';
      return '<svg class="orc-ex-svg" viewBox="0 0 ' + W + ' ' + f1(H) + '" width="' + W + '" height="' + f1(H) + '" role="img" aria-label="' + esc(descricao) + '">'
        + corpo + '</svg>';
    }

    /* ---------- 3.2 Os números de cada exercício ---------- */
    /** Um exercício: as mesmas peças em toda largura (o CSS as arranja em
        bloco ou em linha). O valor em três partes de tamanhos diferentes,
        em linha e separadas por espaços de verdade (o parágrafo não é flex):
        o leitor de tela recebe um texto só, "R$ 16,62 mi", e não três. */
    function itemAno(o, classeValor) {
      const unid = o.total ? UNIDADE.rot : '';
      return '<li class="orc-ex-item' + (noPatamar(o.i) ? ' orc-ex-acento' : '') + '" data-ano="' + o.i + '" data-dica="' + esc(dicaAno(o)) + '">'
        + '<div class="orc-ex-cab">'
        + '<p class="orc-ex-ano">' + esc(o.ano) + '</p>'
        + '<p class="orc-ex-valor"><span class="orc-ex-vsub">R$</span> '
        + '<span class="orc-ex-vnum ' + classeValor + '">' + esc(numeroEx(o.total)) + '</span>'
        + (unid ? ' <span class="orc-ex-vsub">' + esc(unid) + '</span>' : '') + '</p>'
        + '</div>'
        + '<div class="orc-ex-info">'
        + '<p class="orc-ex-parte"><b class="orc-ex-parte-num">' + esc(pctTxt(o)) + '</b> do total</p>'
        + (n > 1 ? '<p class="orc-ex-acum">acumulado ' + esc(pctAcumTxt(o)) + '</p>' : '')
        + '</div>'
        + (comPartes ? '<dl class="orc-ex-comp">' + partesAno.map(function (p) {
          return '<div><dt class="orc-ex-k-rot">' + esc(p.nome) + '</dt><dd class="orc-ex-k-val">' + esc(textoEx(p.de(o))) + '</dd></div>';
        }).join('') + '</dl>' : '')
        + (soComiteNoAno(o) ? '<p class="orc-ex-selos"><span class="orc-ex-selo">só o Comitê Gestor</span></p>' : '')
        + '</li>';
    }
    /* As larguras que um exercício pede, medidas na régua com o CSS de cada
       texto. O espaço entre "R$", o número e a unidade é o do parágrafo do
       valor (12,5px), medido como diferença. */
    function largEspaco() { return Math.max(0, medir('R$ R$', 'orc-ex-valor') - 2 * medir('R$', 'orc-ex-valor')); }
    function largValor(t) {
      const esp = largEspaco();
      const rs = medir('R$', 'orc-ex-vsub') + esp;
      return porAno.reduce(function (m, o) {
        return Math.max(m, rs + medir(numeroEx(o.total), 'orc-ex-vnum orc-ex-v' + t)
          + (o.total && UNIDADE.rot ? esp + medir(UNIDADE.rot, 'orc-ex-vsub') : 0));
      }, 0);
    }
    function largComp() {
      if (!comPartes) return 0;
      return porAno.reduce(function (m, o) {
        return partesAno.reduce(function (mm, p) {
          return Math.max(mm, medir(p.nome, 'orc-ex-k-rot') + COMP_VAO + medir(textoEx(p.de(o)), 'orc-ex-k-val'));
        }, m);
      }, 0);
    }
    function largParteDe(o) { return medir(pctTxt(o), 'orc-ex-parte-num') + 4 + medir('do total', 'orc-ex-parte'); }
    function largAcumDe(o) { return medir('acumulado ' + pctAcumTxt(o), 'orc-ex-acum'); }
    function largParte() { return porAno.reduce(function (m, o) { return Math.max(m, largParteDe(o)); }, 0); }
    function largAcum() { return n > 1 ? porAno.reduce(function (m, o) { return Math.max(m, largAcumDe(o)); }, 0) : 0; }
    /** A linha "27% do total · acumulado 29%" mais larga, com o ponto. */
    function largInfo() {
      return n > 1 ? porAno.reduce(function (m, o) { return Math.max(m, largParteDe(o) + INFO_SEP + largAcumDe(o)); }, 0) : largParte();
    }
    function largSelo() { return porAno.some(soComiteNoAno) ? medir('só o Comitê Gestor', 'orc-ex-selo') + 18 : 0; }
    function largAno() { return porAno.reduce(function (m, o) { return Math.max(m, medir(String(o.ano), 'orc-ex-ano')); }, 0); }

    /** O arranjo numa largura. Em blocos, um por exercício lado a lado (o
        desenho escolhido): todos numa fila quando cabem, com o vão de
        sempre ou, faltando pouco, com 8px (os cinco da GAIA ficam numa fila
        de 702px de caixa para cima, o que cobre toda a faixa de duas
        colunas, inclusive o notebook de 1536px). Quando não cabem numa
        fila: na caixa larga (760px ou mais), filas de blocos com o mesmo
        número de colunas, a última incompleta se for o caso (linhas de
        760px ou mais deixariam a composição longe do ano e do valor); na
        estreita, duas filas só quando cada uma tem três blocos ou mais
        (cinco anos nunca dão 3+2); senão, linhas compactas, uma por
        exercício, com o número ao lado do ano, a parte e o acumulado
        embaixo e a composição à direita (no celular, cinco blocos em três
        filas davam um cartão de 1.161px). Nenhum bloco especial. O número
        tem 22px no máximo (20px nas linhas) e desce a 20 e 18px conforme a
        medida. */
    function arranjo(W) {
      const vao = W >= 760 ? 16 : 12;
      const larg = function (c, v) { return (W - (c - 1) * v) / c; };
      const wComp = largComp(), wParte = largParte(), wAcum = largAcum(), wAno = largAno();
      const piso = Math.ceil(Math.max(largValor(18), wComp, wParte, wAcum, largSelo(), wAno)) + 2;
      function emBlocos(c, v) {
        const w = Math.min(larg(c, v), BLOCO_MAX);
        let t = TAMANHOS[TAMANHOS.length - 1];
        for (let j = 0; j < TAMANHOS.length; j++) { if (largValor(TAMANHOS[j]) + 2 <= w) { t = TAMANHOS[j]; break; } }
        return { modo: 'blocos', cols: c, coluna: larg(c, v) > BLOCO_MAX ? BLOCO_MAX + 'px' : '1fr', vao: v, wComp: wComp, classeValor: 'orc-ex-v' + t };
      }
      if (n <= 1 || larg(n, vao) >= piso) return emBlocos(Math.max(1, n), vao);
      if (larg(n, VAO_JUSTO) >= piso) return emBlocos(n, VAO_JUSTO);
      let c = 1;
      for (let k = n - 1; k > 1; k--) { if (larg(k, vao) >= piso) { c = k; break; } }
      const filas = Math.ceil(n / c), cIgual = Math.ceil(n / filas);
      if (c > 1 && (W >= 760 || (filas === 2 && Math.floor(n / filas) >= 3))) return emBlocos(cIgual, vao);
      // As linhas: o ano e o valor em cima; embaixo, a parte do total e o
      // acumulado; a composição à direita, com 12px de vão, ou embaixo
      // quando nem o número nem a parte cabem ao lado dela. A coluna da
      // esquerda tem a mesma largura em toda linha, e a quebra entre a
      // parte e o acumulado se decide aqui, pela linha mais larga, para
      // todas de uma vez: um ano só com três linhas quebraria o ritmo.
      const wInfo = largInfo();
      const esq = W - 12 - (wComp ? Math.ceil(wComp + 2) : 0);
      for (let k = 0; k < TAMANHOS_LINHA.length; k++) {
        const t = TAMANHOS_LINHA[k];
        if (Math.max(wAno + 10 + largValor(t), wParte, wAcum) + 2 <= esq) {
          return { modo: 'linhas', lado: true, quebra: wInfo + 2 > esq, vao: vao, wComp: wComp, classeValor: 'orc-ex-v' + t };
        }
      }
      const t = wAno + 10 + largValor(TAMANHOS_LINHA[0]) + 2 <= W ? TAMANHOS_LINHA[0] : TAMANHOS_LINHA[TAMANHOS_LINHA.length - 1];
      return { modo: 'linhas', lado: false, quebra: wInfo + 2 > W, vao: vao, wComp: wComp, classeValor: 'orc-ex-v' + t };
    }
    function montarAnos(lista, W) {
      const a = arranjo(W);
      const linhas = a.modo === 'linhas';
      lista.className = 'orc-ex-anos' + (linhas ? ' orc-ex-linhas' + (a.lado ? '' : ' orc-ex-empilha') + (a.quebra ? ' orc-ex-quebra' : '') : '');
      lista.style.gridTemplateColumns = linhas ? '' : 'repeat(' + a.cols + ', minmax(0, ' + a.coluna + '))';
      lista.style.setProperty('--orc-ex-vao', a.vao + 'px');
      // A composição com a mesma largura em toda linha: rótulos e valores
      // alinhados de um ano ao outro (e 2px de folga sobre a medida).
      lista.style.setProperty('--orc-ex-comp', Math.ceil(a.wComp + 2) + 'px');
      lista.innerHTML = porAno.map(function (o) { return itemAno(o, a.classeValor); }).join('');
    }

    /* ---------- O realce ligado e a dica ---------- */
    /** O ponteiro num ano (segmento da faixa ou bloco) acende o outro e
        apaga os demais segmentos; fora deles, tudo volta. O bloco de um ano
        zerado, sem segmento na faixa, acende só a si: a faixa não apaga.
        Com mouse e caneta, o realce segue o ponteiro; no toque, vem com o
        toque de fato (pointerup), porque um gesto de rolar que começa num
        bloco dá pointerdown e depois pointercancel, e deixaria um ano aceso.
        Esc, a rolagem e um toque fora do cartão limpam. */
    function ligarRealce(caixa) {
      if (caixa._orcRealce) return;
      caixa._orcRealce = true;
      function marcar(ano) {
        if (ano === caixa._orcAnoAtivo) return;
        caixa._orcAnoAtivo = ano;
        caixa.querySelectorAll('.orc-ex-ligado').forEach(function (e) { e.classList.remove('orc-ex-ligado'); });
        const faixa = caixa.querySelector('.orc-ex-faixa');
        if (faixa) faixa.classList.toggle('orc-ex-ligado-on', ano != null && !!faixa.querySelector('[data-ano="' + ano + '"]'));
        if (ano != null) caixa.querySelectorAll('[data-ano="' + ano + '"]').forEach(function (e) { e.classList.add('orc-ex-ligado'); });
      }
      function sob(ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-ano]') : null;
        marcar(alvo && caixa.contains(alvo) ? alvo.getAttribute('data-ano') : null);
      }
      function semToque(ev) { if (ev.pointerType !== 'touch') sob(ev); }
      caixa.addEventListener('pointermove', semToque, comSinal);
      caixa.addEventListener('pointerdown', semToque, comSinal);
      caixa.addEventListener('pointerup', function (ev) { if (ev.pointerType === 'touch') sob(ev); }, comSinal);
      caixa.addEventListener('pointercancel', function () { marcar(null); }, comSinal);
      caixa.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') marcar(null); }, comSinal);
      document.addEventListener('pointerdown', function (ev) { if (!caixa.contains(ev.target)) marcar(null); }, comSinal);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') marcar(null); }, comSinal);
      window.addEventListener('scroll', function () { marcar(null); }, { passive: true, signal: controle.signal });
    }
    /** A dica sob o ponteiro: toda marca com data-dica="Primeira linha|
        segunda linha" mostra a dica ao passar o ponteiro, ao tocar ou ao
        receber o foco; a primeira linha vai em negrito. A dica mora na caixa
        (posição relativa) e volta a ela se um redesenho a tirar. Chamar de
        novo na mesma caixa não liga nada em dobro. Os valores dela também
        estão escritos no cartão e na tabela: a dica só detalha. No toque,
        ela vem com o toque de fato, como o realce; Esc, a rolagem, um
        toque fora e o redesenho a fecham. */
    function ligarDicas(caixa) {
      if (!caixa || caixa._orcDicas) return;
      caixa._orcDicas = true;
      if (getComputedStyle(caixa).position === 'static') caixa.style.position = 'relative';
      const dica = document.createElement('div');
      dica.className = 'orc-dica';
      dica.setAttribute('role', 'tooltip');
      dica.hidden = true;
      let atual = null;
      /** A posição: em cima do ponto quando cabe na caixa e na tela; senão
          embaixo (no toque, 40px abaixo, para o dedo não cobrir a dica); e,
          se embaixo ela sairia da tela, em cima mesmo fora da caixa ou,
          sem lugar nenhum, presa entre as bordas da janela. As contas são em
          coordenadas da tela; a dica fica na caixa. */
      function mostrar(alvo, x, y, toque) {
        if (!dica.isConnected) caixa.appendChild(dica);
        if (alvo !== atual) {
          atual = alvo;
          dica.innerHTML = String(alvo.getAttribute('data-dica') || '').split('|').map(function (l, i) {
            return i ? '<span>' + esc(l) + '</span>' : '<b>' + esc(l) + '</b>';
          }).join('');
        }
        dica.hidden = false;
        const cr = caixa.getBoundingClientRect();
        const dw = dica.offsetWidth, dh = dica.offsetHeight;
        const alturaTela = window.innerHeight || document.documentElement.clientHeight || 0;
        let esq = x - cr.left + 14;
        if (esq + dw > cr.width) esq = x - cr.left - dw - 14;
        esq = Math.max(0, Math.min(cr.width - dw, esq));
        const emCima = y - dh - 12;
        let topo = emCima >= Math.max(cr.top, 8) ? emCima : y + (toque ? 40 : 18);
        if (alturaTela && topo + dh > alturaTela - 8) topo = emCima >= 8 ? emCima : Math.max(8, alturaTela - dh - 8);
        dica.style.left = Math.round(esq) + 'px';
        dica.style.top = Math.round(topo - cr.top) + 'px';
      }
      function esconder() {
        if (!atual && dica.hidden) return;
        atual = null;
        dica.hidden = true;
      }
      caixa._orcEsconderDica = esconder;
      function sobPonteiro(ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-dica]') : null;
        if (alvo && caixa.contains(alvo)) mostrar(alvo, ev.clientX, ev.clientY, ev.pointerType === 'touch'); else esconder();
      }
      function semToque(ev) { if (ev.pointerType !== 'touch') sobPonteiro(ev); }
      caixa.addEventListener('pointermove', semToque, comSinal);
      caixa.addEventListener('pointerdown', semToque, comSinal);
      caixa.addEventListener('pointerup', function (ev) { if (ev.pointerType === 'touch') sobPonteiro(ev); }, comSinal);
      caixa.addEventListener('pointercancel', esconder, comSinal);
      caixa.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') esconder(); }, comSinal);
      document.addEventListener('pointerdown', function (ev) { if (!caixa.contains(ev.target)) esconder(); }, comSinal);
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') esconder(); }, comSinal);
      caixa.addEventListener('focusin', function (ev) {
        const alvo = ev.target && ev.target.closest ? ev.target.closest('[data-dica]') : null;
        if (alvo && caixa.contains(alvo)) { const caixaAlvo = alvo.getBoundingClientRect(); mostrar(alvo, caixaAlvo.left + caixaAlvo.width / 2, caixaAlvo.top, false); }
      }, comSinal);
      caixa.addEventListener('focusout', esconder, comSinal);
      window.addEventListener('scroll', esconder, { passive: true, signal: controle.signal });
    }
    /** A faixa e os blocos na largura W (o redesenhar chama de novo quando
        a largura da caixa muda). A dica e o realce de antes saem: a dica
        ficaria com o texto e a posição de um ano que o redesenho moveu. Os
        blocos vêm primeiro, com a dica e o realce ligados: uma falha na
        faixa (que o redesenhar leva ao console) não leva os blocos junto, e
        o bloco da faixa, que nasce oculto, só aparece desenhado (sem ela, o
        rótulo "Parte de cada exercício no total" ficaria sobre o vazio). */
    function desenharQuando(caixa, W) {
      if (caixa._orcEsconderDica) caixa._orcEsconderDica();
      caixa._orcAnoAtivo = null;
      const lista = caixa.querySelector('.orc-ex-anos');
      if (lista) montarAnos(lista, W);
      ligarDicas(caixa);
      ligarRealce(caixa);
      const faixa = caixa.querySelector('.orc-ex-faixa');
      if (faixa) {
        // A tinta do rótulo sobre o acento no tema claro sai da cor da rede
        // (no escuro o acento é a cor clareada e a tinta é sempre a escura).
        try {
          const hex = hexDeCss(getComputedStyle(raiz).getPropertyValue('--uc-primary'));
          if (hex) faixa.style.setProperty('--orc-ex-acento-ink-claro', tinta(hex));
        } catch (e) { /* fica a tinta padrão do CSS */ }
        faixa.classList.remove('orc-ex-ligado-on');
        faixa.innerHTML = faixaExercicios(W);
        faixa.parentNode.hidden = !faixa.innerHTML;
      }
    }

    // A tabela exata, sem a coluna do acumulado (o de cada ano está no bloco
    // dele): cabe sem rolar a partir de 760px; abaixo disso a coluna
    // Exercício fica fixa. A linha Total soma o que a tabela mostra (com o
    // dado coerente, é o total de cada linha; com o desalinhado, o console
    // já avisou). Os cabeçalhos vão sem as amostras dos tons dos temas: no
    // cartão 3 o verde quer dizer patamar, e os nomes estão escritos.
    const tabelaGrafico = n ? '<details class="orc-detalhes">'
      + '<summary><span class="orc-sum-abrir">Ver a tabela por exercício</span><span class="orc-sum-fechar">Ocultar a tabela</span>' + CHEVRON + '</summary>'
      + '<div class="orc-rolagem"><table class="orc-tabela"><caption class="orc-sr">Orçamento por exercício'
      + (modTemas.length ? ', por tema' + (cgSerie ? ' e Comitê Gestor' : '') : cgSerie ? ', do Comitê Gestor' : '') + ', com o total, em reais</caption>'
      + '<thead><tr><th scope="col">Exercício</th>' + legendaSeries.map(function (sr) {
        return '<th scope="col">' + esc(sr.curto) + '</th>';
      }).join('') + '<th scope="col">Total</th></tr></thead><tbody>'
      + anos.map(function (a, i) {
        return '<tr><th scope="row">' + esc(a) + '</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(sr.valores[i])) + '</td>'; }).join('')
          + '<td>' + esc(semRs(porAno[i].total)) + '</td></tr>';
      }).join('')
      + '<tr class="orc-total"><th scope="row">Total</th>' + legendaSeries.map(function (sr) { return '<td>' + esc(semRs(somaDe(sr.valores))) + '</td>'; }).join('')
      + '<td>' + esc(semRs(acumFinal)) + '</td></tr>'
      + '</tbody></table></div>' + DICA_ROLAGEM + '<p class="orc-leitura">Valores em reais.</p></details>' : '';
    // O esqueleto: as duas peças com o rótulo de cada uma; a faixa e o
    // arranjo dos blocos saem na largura real. Até o primeiro desenho, os
    // blocos ficam numa coluna só (o padrão do CSS, que serve a qualquer
    // largura e a qualquer número de anos), e a faixa, oculta.
    const temAnos = n > 0 && maxAno > 0;
    const corpoQuando = temAnos
      ? '<div class="orc-ex" id="orc-ex">'
        + (comValor >= 2
          ? '<div class="orc-ex-bloco" hidden><p class="orc-rotulo">Parte de cada exercício no total</p><div class="orc-ex-faixa"></div></div>'
          : '')
        + '<div class="orc-ex-bloco"><p class="orc-rotulo">' + (n > 1 ? 'Orçamento de cada exercício' : 'Orçamento do exercício') + '</p>'
        + '<ul class="orc-ex-anos" role="list" aria-label="Orçamento por exercício">' + porAno.map(function (o) { return itemAno(o, 'orc-ex-v22'); }).join('') + '</ul></div>'
        + '</div>'
        + tabelaGrafico
      : '<p class="orc-leitura">A proposta não traz valores por exercício.</p>';
    // O destaque diz o que o cartão não escreve de uma vez: o exercício de
    // maior valor, com a parte dele no total, e o fim do ano em que o
    // acumulado passa da metade (a marca da faixa mostra onde). Os
    // percentuais saem como nos blocos ("mais de 99%", não "100%" antes do
    // último ano). Com dois anos ou mais empatados no maior valor, nenhum
    // é "o" maior: o número grande passa a ser a parte de cada um, e o texto
    // nomeia os anos, ou diz que todo exercício com valor tem a mesma parte.
    let destaqueQuando = null;
    if (n === 1 && maxAno > 0) {
      destaqueQuando = { icone: 'fi-rr-chart-histogram', numero: String(anos[0]), unidade: '', texto: 'é o único exercício: ' + fmtCompacto(porAno[0].total) + '.' };
    } else if (iMax >= 0) {
      const iMetade = porAno.findIndex(function (o) { return o.acumulado >= acumFinal / 2; });
      const fimAcum = iMetade >= 0 && iMetade < n - 1
        ? '; ao fim de ' + anos[iMetade] + ', o acumulado chega a ' + pctFrase(pctAcumTxt(porAno[iMetade])) + ' do total.' : '.';
      const empatados = porAno.filter(function (o) { return Math.abs(o.total - maxAno) < 0.005; });
      if (empatados.length < 2) {
        destaqueQuando = {
          icone: 'fi-rr-chart-histogram', numero: String(anos[iMax]), unidade: '',
          texto: 'é o exercício de maior valor, com ' + pctFrase(pctTxt(porAno[iMax])) + ' do total' + fimAcum,
        };
      } else {
        destaqueQuando = {
          icone: 'fi-rr-chart-histogram', numero: fmtInt(pctAnos[iMax]), unidade: '%',
          texto: (empatados.length === comValor
            ? 'do total em cada exercício' + (comValor < n ? ' com valor' : '')
            : 'do total em cada um dos exercícios de maior valor, ' + listar(empatados.map(function (o) { return String(o.ano); })))
            + fimAcum,
        };
      }
    }
    // A medida diz o que as duas peças mostram; sem a faixa (um exercício
    // só com valor), só os números de cada ano.
    const comAsPartes = comPartes ? ', com a parte ' + (modTemas.length > 1 ? 'dos temas' : 'do tema') + ' e a do Comitê Gestor.' : '.';
    const medidaQuando = !temAnos ? 'O orçamento por exercício.'
      : comValor >= 2 ? 'Como o total aprovado se distribui pelos exercícios, e o orçamento de cada ano' + comAsPartes
        : (n > 1 ? 'O orçamento de cada exercício' : 'O orçamento do exercício') + comAsPartes;
    // A fonte diz de onde vem a soma, só com o que a rede tem.
    const origens = [];
    if (modTemas.length) origens.push(modTemas.length > 1 ? 'dos temas' : 'do tema');
    if (cgSerie) origens.push('das instituições do Comitê Gestor');
    const fonteQuando = origens.length
      ? 'Soma, por exercício, das rubricas ' + origens.join(' e ') + ' na proposta aprovada.'
      : 'Proposta aprovada da Rede.';
    const cartaoQuando = api.painel({
      id: 'orc-quando', classe: 'orc-cartao orc-c3', tag: 'Exercícios', icone: icone('fi-rr-calendars'),
      titulo: 'Cronograma orçamentário',
      medida: medidaQuando,
      corpo: corpoQuando,
      destaque: destaqueQuando,
      fonte: fonteQuando,
    });

    /* ============================================================
     * 4. Distribuição por instituição.  Barras do Comitê Gestor por instituição (D).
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
        id: 'orc-comite', classe: 'orc-cartao orc-c4', tag: 'Comitê Gestor', icone: icone('fi-rr-landmark-alt'),
        titulo: 'Distribuição por instituição',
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
    envolverCabecalhos(raiz);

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

    // O cartão 3 (a faixa e os blocos) na largura real da caixa, e de novo
    // quando ela muda. Uma falha nele fica no console e não leva junto os
    // outros cartões.
    const caixaQuando = raiz.querySelector('#orc-ex');
    let larguraQuando = 0;
    function redesenhar() {
      if (controle.signal.aborted) return;
      if (caixaQuando) {
        const w = Math.max(240, Math.floor(caixaQuando.clientWidth || 0));
        if (w !== larguraQuando) {
          larguraQuando = w;
          try { desenharQuando(caixaQuando, w); } catch (e) { console.error('[orçamento] o cartão Quando? falhou ao desenhar.', e); }
        }
      }
      medirFaixa();
      medirRolagem();
    }
    redesenhar();
    // Quando a fonte da página termina de carregar, as larguras medidas mudam:
    // a régua mede de novo e o cartão 3 é redesenhado. Cada face que ainda
    // carrega no primeiro desenho avisa ao chegar (FontFace.loaded), sem
    // esperar as outras: o ready de document.fonts só resolve quando TODAS as
    // fontes da página chegam, e com a dos ícones lenta (vem de outro
    // servidor) a Inter já estava na tela com as posições medidas na fonte de
    // reserva, e um rótulo de fora da faixa passava da borda do cartão
    // (medido em 07/10/2026). O ready segue como rede, para a face que só
    // começa a carregar depois daqui.
    function fonteChegou() { medidas = {}; larguraQuando = 0; redesenhar(); }
    if (document.fonts) {
      try {
        document.fonts.forEach(function (face) {
          if (face.status === 'loading') face.loaded.then(fonteChegou, function () { /* não veio: fica a de reserva */ });
        });
      } catch (e) { /* sem como listar as faces: fica o ready */ }
      if (document.fonts.ready) document.fonts.ready.then(fonteChegou);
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
