/* hero-numeros.js: proposta B, "A Rede em números", para a entrada do site
   (o hero com o globo), de 11/10/2026, só na prévia local. Companheiro de
   hero-numeros.css; o mecanismo é o de hero.js (?hero=numeros).

   O nome da rede cresce (clamp(48px, 3.6vw, 72px), 800, na Inter que a
   página já carrega) e, abaixo dos dois parágrafos, entra uma fileira de
   quatro fatos da rede em cartões (.hgo-fatos, com a classe hgo-extra): os
   programas de pós-graduação (r.ppgs), as instituições (r.ies), os temas de
   pesquisa (r.temas) e o total aprovado (r.resumo.total, "R$ 62,4 mi"), com
   o período (r.anos) numa linha de apoio. Cada número vem dos dados: sem o
   dado, o cartão não entra; sem o resumo, só o nome cresce. A coluna de
   texto vai a 760px e a grade do hero passa a duas colunas iguais, centradas
   (ver o CSS). Abaixo de 900px a fileira some: ali o espaço não sobra.

   Em produção: as regras de hero-numeros.css entram na constante CSS do
   widget (sob .hgo-root, sem o prefixo da proposta), e o bloco de fatos
   nasce por uma porta nova do widget, fatos(hero, lista), ao lado de logos
   e rede; abertura.js a chama em init(), depois de lerResumo, com os quatro
   fatos montados do resumo público, como logosNoHero faz com hero_logos. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};

  /* "62,4": o total em milhões, com uma casa e vírgula brasileira. */
  function milhoes(v) {
    return (v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function contar(lista) {
    return Array.isArray(lista) ? lista.length : 0;
  }

  /* Os fatos, só os que os dados sustentam. `num` é o que aparece em
     grande; `pre` e `pos` são os afixos menores (R$ e mi). */
  function fatos(r) {
    var lista = [];
    var ppgs = contar(r.ppgs);
    var ies = contar(r.ies);
    var temas = contar(r.temas);
    var total = r.resumo ? Number(r.resumo.total) : 0;
    if (ppgs) lista.push({ num: String(ppgs), rotulo: 'programas de pós-graduação' });
    if (ies) lista.push({ num: String(ies), rotulo: 'instituições' });
    if (temas) lista.push({ num: String(temas), rotulo: 'temas de pesquisa' });
    if (total > 0) lista.push({ pre: 'R$', num: milhoes(total), pos: 'mi', posTitulo: 'milhões', rotulo: 'aprovados' });
    return lista;
  }

  /* "2026 a 2030", do primeiro ao último ano do resumo. */
  function periodo(anos) {
    var ns = (Array.isArray(anos) ? anos : []).map(Number).filter(isFinite);
    if (!ns.length) return '';
    var a = Math.min.apply(null, ns);
    var b = Math.max.apply(null, ns);
    return a === b ? String(a) : a + ' a ' + b;
  }

  /* A cabeça da fileira é a linha de apoio: o que são os números e de
     quando ("A Rede em números · 2026 a 2030"). Vai em cima, e não abaixo
     da fileira, porque abaixo parecia colada ao primeiro cartão. */
  function montar(lista, textoPeriodo) {
    var bloco = document.createElement('div');
    bloco.className = 'hgo-fatos hgo-extra';
    /* O bloco tem nome para o leitor de tela: o da cabeça. */
    bloco.setAttribute('role', 'group');
    bloco.setAttribute('aria-labelledby', 'hgo-fatos-cabeca');
    var cabeca = document.createElement('p');
    cabeca.className = 'hgo-fatos-cabeca';
    cabeca.id = 'hgo-fatos-cabeca';
    cabeca.textContent = 'A Rede em números' + (textoPeriodo ? ' · ' + textoPeriodo : '');
    bloco.appendChild(cabeca);
    var ul = document.createElement('ul');
    ul.className = 'hgo-fatos-lista';
    ul.setAttribute('role', 'list');
    lista.forEach(function (f) {
      var li = document.createElement('li');
      li.className = 'hgo-fato';
      var num = document.createElement('span');
      num.className = 'hgo-fato-num';
      if (f.pre) {
        var pre = document.createElement('small');
        pre.textContent = f.pre;
        num.appendChild(pre);
        num.appendChild(document.createTextNode(' '));
      }
      num.appendChild(document.createTextNode(f.num));
      if (f.pos) {
        var pos = document.createElement('abbr');
        pos.textContent = f.pos;
        if (f.posTitulo) pos.title = f.posTitulo;
        num.appendChild(document.createTextNode(' '));
        num.appendChild(pos);
      }
      var rotulo = document.createElement('span');
      rotulo.className = 'hgo-fato-rotulo';
      rotulo.textContent = f.rotulo;
      li.appendChild(num);
      li.appendChild(rotulo);
      ul.appendChild(li);
    });
    bloco.appendChild(ul);
    return bloco;
  }

  window.CGT_HERO_EXTRA.numeros = {
    nome: 'A Rede em números',
    aplicar: function (hero, ctx) {
      var texto = hero.querySelector('.hgo-text');
      if (!texto) return;
      var antigo = texto.querySelector('.hgo-fatos');
      if (antigo) antigo.remove();
      var r = ctx && ctx.r;
      if (r) {
        var lista = fatos(r);
        if (lista.length) texto.appendChild(montar(lista, periodo(r.anos)));
      }
      /* A grade mudou de medida (duas colunas iguais; globo maior nas telas
         largas) e o widget só remede o canvas no resize da janela: um agora,
         para a coluna nova, e outro quando a transição de 0,6s do max-width
         do canvas (640px para 760px a partir de 2200px, e 760px para 480px
         com o vídeo) termina; sem o segundo, o buffer do globo ficaria no
         tamanho antigo, esticado. */
      var remedir = function () { window.dispatchEvent(new Event('resize')); };
      requestAnimationFrame(remedir);
      var canvas = hero.querySelector('canvas.hgo-canvas');
      if (canvas && !canvas.hasAttribute('data-hgo-remede')) {
        canvas.setAttribute('data-hgo-remede', '1');
        canvas.addEventListener('transitionend', function (e) {
          if (e.propertyName === 'max-width') remedir();
        });
      }
    }
  };
})();
