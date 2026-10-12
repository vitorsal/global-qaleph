/* hero-temas.js: proposta E, "Os quatro temas", para a ENTRADA do site (o
   hero com o globo), de 11/10/2026, só na prévia local. Companheiro de
   hero-temas.css; o mecanismo é o de hero.js (?hero=temas).

   O nome da rede cresce (clamp(48px, 3.6vw, 72px), peso 800, na Inter que
   a página já carrega) e, abaixo dos dois parágrafos, entram os temas de
   pesquisa da rede, vindos do resumo público (r.temas, em ordem de
   número): uma grade 2x2 de cartões, cada um com o número do tema num selo
   redondo no ciano, o nome do tema e quantas instituições participam dele
   (ies_participantes). Acima da grade, o rótulo "Quatro temas de pesquisa"
   (o numeral vem da contagem; nada é inventado). A coluna de texto cresce
   de 520 para 780px e a grade do hero dá mais largura a ela; acima de
   2200px tudo cresce um ponto e o globo vai a 720px, e entre 1281 e
   1600px ele vai a 600, para o texto não encostar nele. Em laptops de
   pouca altura (até 870px: 1366x768, 1536x864) os espaços apertam para a
   folha não entrar debaixo da barra de logos; até 1280px de largura ou
   700px de altura os cartões ficam só com número e nome; abaixo de 900px
   a grade some (no celular o espaço não sobra, e o que fica é o de
   produção com o nome um pouco maior).

   A lista é um <ol> com role="list" explícito (com list-style: none o
   Safari e o VoiceOver deixam de a anunciar como lista) e o rótulo a nomeia
   (aria-labelledby). O número do selo é lido: "Tema 1" é a identidade do
   tema no projeto, e o NVDA não anuncia a posição de item sem marcador.
   Idempotente: aplicar de novo troca o bloco.

   Em produção: o CSS do nome, da coluna e dos cartões entra na constante
   CSS do widget (hero-widget.js), e montar() vira uma função temas(root,
   lista) do widget, ao lado de rede() e logos(); abertura.js a chama em
   init(), como logosNoHero(r), com r.temas, pela mesma espera do mount. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};

  /* O numeral do rótulo, por extenso enquanto for pequeno. */
  var POR_EXTENSO = { 1: 'Um', 2: 'Dois', 3: 'Três', 4: 'Quatro', 5: 'Cinco', 6: 'Seis' };

  /* O bloco: rótulo + lista ordenada dos temas (um cartão por tema). */
  function montar(temas) {
    var bloco = document.createElement('div');
    bloco.className = 'hgo-extra hgo-temas';

    var n = temas.length;
    var rotulo = document.createElement('p');
    rotulo.className = 'hgo-temas-rotulo';
    rotulo.id = 'hgo-temas-rotulo';
    rotulo.textContent = (POR_EXTENSO[n] || String(n)) + (n === 1 ? ' tema de pesquisa' : ' temas de pesquisa');
    bloco.appendChild(rotulo);

    var lista = document.createElement('ol');
    lista.className = 'hgo-temas-lista';
    lista.setAttribute('role', 'list');
    lista.setAttribute('aria-labelledby', rotulo.id);
    temas.forEach(function (t) {
      var item = document.createElement('li');
      item.className = 'hgo-tema';

      var selo = document.createElement('span');
      selo.className = 'hgo-tema-num';
      /* O número fica num span próprio dentro do selo: a conferência mede o
         contraste de cada texto contra a moldura em volta da caixa dele, e
         a caixa do número tem de ficar dentro do disco ciano. */
      var num = document.createElement('span');
      num.className = 'hgo-tema-num-txt';
      num.textContent = String(t.numero);
      selo.appendChild(num);
      item.appendChild(selo);

      var nome = document.createElement('span');
      nome.className = 'hgo-tema-nome';
      nome.textContent = t.tema;
      item.appendChild(nome);

      var ies = Array.isArray(t.ies_participantes) ? t.ies_participantes.length : 0;
      if (ies) {
        var part = document.createElement('span');
        part.className = 'hgo-tema-ies';
        part.textContent = ies + (ies === 1 ? ' instituição' : ' instituições');
        item.appendChild(part);
      }
      lista.appendChild(item);
    });
    bloco.appendChild(lista);
    return bloco;
  }

  window.CGT_HERO_EXTRA.temas = {
    nome: 'Os quatro temas',
    aplicar: function (hero, ctx) {
      var texto = hero.querySelector('.hgo-text');
      if (!texto) return;
      var antigo = texto.querySelector('.hgo-temas');
      if (antigo) antigo.remove();

      var temas = ctx && ctx.r && Array.isArray(ctx.r.temas) ? ctx.r.temas.slice() : [];
      temas = temas
        .filter(function (t) { return t && t.tema; })
        .sort(function (a, b) { return (Number(a.numero) || 0) - (Number(b.numero) || 0); });
      if (temas.length) texto.appendChild(montar(temas));

      /* A coluna do globo muda de largura com a proposta (a grade do hero
         passa de 1.3fr 1fr a 1.15fr 1fr, e o canvas a 600 ou 720px) e o
         widget só redimensiona o renderizador no resize da janela e nos
         primeiros 300ms do mount: sem este aviso o canvas ficaria esticado
         pelo CSS, com o globo oval. Um quadro depois, para o CSS já valer,
         e de novo aos 700ms, quando as transições de 0,6s do widget (vão da
         grade e tamanho do canvas) já pousaram no valor final. */
      var avisar = function () { window.dispatchEvent(new Event('resize')); };
      requestAnimationFrame(avisar);
      setTimeout(avisar, 700);
    }
  };
})();
