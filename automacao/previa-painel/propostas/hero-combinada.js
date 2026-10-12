/* hero-combinada.js: a proposta B ("A Rede em números") com o lockup da A
   ("Nome-manchete"), para a entrada do site, 11/10/2026, só na prévia
   local. Companheiro de hero-combinada.css; o mecanismo é o de hero.js
   (?hero=combinada). É o enxerto que os três juízes apontaram.

   Da A: a folha vai para o lado do nome, dentro de .hgo-rede, e o nome vai
   a escala de manchete (clamp(56px, 5vw, 112px), Inter 800), com o nome
   por extenso como abertura. Da B: o quadro de duas colunas iguais
   centrado na tela, a fileira de quatro fatos da rede (programas,
   instituições, temas, total aprovado, com o período na cabeça) abaixo
   dos parágrafos, as margens para o botão de Libras e os conjuntos
   compactos. Os parágrafos ficam numa coluna só (as duas colunas da A
   saíam desiguais). Abaixo de 900px a fileira some; o lockup fica.

   O JS faz três coisas, idempotentes: (1) leva a folha para antes do h1;
   (2) monta a fileira de fatos a partir do resumo (sem o dado, o cartão
   não entra; sem o resumo, só o lockup); (3) avisa o widget de que o
   canvas mudou de medida (ele só remede o globo no resize da janela).

   Em produção: o CSS entra na constante CSS do widget (regras de
   .hgo-com-rede); o movimento da folha e o aviso de resize entram em
   rede(); a fileira nasce por uma porta nova do widget, fatos(hero,
   lista), chamada por abertura.js em init(), depois de lerResumo, como
   logosNoHero. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};

  /* "62,4": o total em milhões, com uma casa e vírgula brasileira. */
  function milhoes(v) {
    return (v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function contar(lista) {
    return Array.isArray(lista) ? lista.length : 0;
  }

  /* Os fatos, só os que os dados sustentam. */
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

  function montarFatos(lista, textoPeriodo) {
    var bloco = document.createElement('div');
    bloco.className = 'hgo-fatos hgo-extra';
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

  /* O widget escuta só o resize da janela: três avisos cobrem a transição
     de 0,6s que ele põe no teto do canvas. */
  function avisarResize() {
    [0, 350, 700].forEach(function (ms) {
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, ms);
    });
  }

  window.CGT_HERO_EXTRA.combinada = {
    nome: 'B com o lockup da A',
    aplicar: function (hero, ctx) {
      var texto = hero.querySelector('.hgo-text');
      var rede = hero.querySelector('.hgo-rede');
      var nome = hero.querySelector('.hgo-rede-nome');
      if (!texto || !rede || !nome) return;

      /* (1) O lockup: a folha entra no bloco do nome, antes do h1. */
      var folha = hero.querySelector('.hgo-project-logo');
      if (folha && folha.parentNode !== rede) rede.insertBefore(folha, nome);

      /* (2) A fileira de fatos, no fim do bloco de texto. */
      var antigo = texto.querySelector('.hgo-fatos');
      if (antigo) antigo.remove();
      var r = ctx && ctx.r;
      if (r) {
        var lista = fatos(r);
        if (lista.length) texto.appendChild(montarFatos(lista, periodo(r.anos)));
      }

      /* (3) O globo acompanha a grade nova. */
      avisarResize();
      var canvas = hero.querySelector('canvas.hgo-canvas');
      if (canvas && !canvas.hasAttribute('data-hgo-remede')) {
        canvas.setAttribute('data-hgo-remede', '1');
        canvas.addEventListener('transitionend', function (e) {
          if (e.propertyName === 'max-width') window.dispatchEvent(new Event('resize'));
        });
      }
    }
  };
})();
