/* titulos-selo.js: proposta D, "Ícone-selo", dos títulos dos cartões do
   orçamento (10/10/2026), só na prévia local. Companheiro de titulos-selo.css;
   titulos.js carrega os dois com `?titulos=selo`.

   O ícone sai da pílula e vira um selo quadrado à esquerda do texto; à
   direita, a etiqueta (sem pílula, no acento) sobre o título grande, e a
   medida abaixo, alinhada com o texto. Uma borda de 4px no acento acompanha
   a altura do cabeçalho. Nos três painéis de "A Rede em números" o mesmo
   aplicar serviria tal qual (o cabeçalho é o mesmo .ab-painel-cab), com o
   CSS escopado em #abertura; no painel das bolsas, que tem moldura e 18px de
   recuo, a borda sangraria até a beira do cartão com margin-left negativo.

   aplicar(raiz) só mexe no DOM do cabeçalho: tira o <i> da etiqueta, põe
   dentro de um <span class="orc-icone-selo" aria-hidden="true"> no começo
   do cabeçalho e marca o cabeçalho com .orc-cab-icone-selo (a grade do
   CSS). O nome não é orc-selo porque esse já é, em produção, o selo
   numerado dos temas no corpo do cartão. O h3 e a medida não são tocados;
   a etiqueta fica só com o texto, legível.
   Idempotente: um cabeçalho que já tem o selo é deixado como está. Sem
   ícone na etiqueta não há selo nem grade: o cabeçalho segue em coluna, com
   os mesmos tamanhos de letra. */
(function () {
  window.CGT_ORC_TITULOS_EXTRA = window.CGT_ORC_TITULOS_EXTRA || {};

  function filhoDireto(pai, classe) {
    for (var i = 0; i < pai.children.length; i++) {
      if (pai.children[i].classList.contains(classe)) return pai.children[i];
    }
    return null;
  }

  window.CGT_ORC_TITULOS_EXTRA.selo = {
    nome: 'Ícone-selo',
    aplicar: function (raiz) {
      raiz.querySelectorAll('.ab-painel-cab').forEach(function (cab) {
        if (filhoDireto(cab, 'orc-icone-selo')) return;
        var tag = filhoDireto(cab, 'ab-painel-tag');
        var icone = tag ? tag.querySelector('i.fi') : null;
        if (!icone) return;
        var selo = document.createElement('span');
        selo.className = 'orc-icone-selo';
        selo.setAttribute('aria-hidden', 'true');
        selo.appendChild(icone);
        cab.insertBefore(selo, cab.firstChild);
        cab.classList.add('orc-cab-icone-selo');
      });
    }
  };
})();
