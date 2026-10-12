/* hero-instituicoes.js: proposta C, "As seis instituições", para a ENTRADA
   do site (o hero com o globo), 11/10/2026, só na prévia local. Companheira
   de hero-instituicoes.css; o mecanismo é o de hero.js (?hero=instituicoes).

   O nome da rede cresce (clamp(48px, 3.6vw, 72px), peso 800, na Inter que a
   página já carrega) e a coluna de texto alarga (740px; 780px acima de
   2200px). Abaixo dos dois parágrafos entra o bloco .hgo-ies (classe
   hgo-extra): uma frase gerada das IES do resumo público ("Coordenada pela
   UFG, com IF Goiano, URCA, UFRRJ, UNIFESP e UNISC", lendo sigla e papel de
   ctx.r.ies, na ordem do campo `ordem`) e a fileira das seis logos em
   caixas brancas, a coordenadora primeiro, um pouco maior e com um fio no
   ciano da marca. Cada caixa é um link para o site da IES (nova aba, rel
   noopener, aria-label "Site da UFG" etc.; sem site, é só a caixa). Nada de
   número inventado: tudo o que se lê vem do resumo.

   Abaixo de 900px (uma coluna: tablet em retrato, celular) as logos somem
   e fica só a frase, porque ali o espaço não sobra (duas fileiras de três
   passavam por cima do chevron no tablet); até 380px sai a frase também.
   Em janelas baixas do desktop o que entrou sai por degraus de altura
   antes de cortar (o CSS explica). O globo muda em duas faixas: a 2560
   cresce para 720px e no empilhado o canvas ganha altura fixa (320px no
   tablet em retrato, 240px no celular), porque com height: 100% a altura
   dele vinha da proporção do buffer e crescia a cada resize (o CSS
   explica); em 1440 e 1024 a coluna dele cede um pouco à do texto (grid
   1.15fr 1fr). Como o widget só remede o canvas no resize da janela, o JS
   dispara um resize depois de aplicar (e de novo depois da transição de
   0,6s do max-width do canvas), para o globo não ficar com o buffer de um
   tamanho e a caixa de outro.

   Para produção: o CSS vai para a constante CSS do widget (hero-widget.js:
   .hgo-rede-nome, .hgo-text, as regras .hgo-ies-*, os dois tamanhos novos
   do canvas e os pontos de quebra por largura e por altura); o JS vira uma
   porta `ies(containerEl, lista)` do widget, irmã de logos() e rede(), e
   abertura.js a chama no init(), depois de lerResumo(), como `iesNoHero(r)`
   (a mesma espera de logosNoHero, com r.ies). O disparo de resize deixa de
   existir: com o CSS no widget, o canvas já nasce no tamanho certo. */
(function () {
  window.CGT_HERO_EXTRA = window.CGT_HERO_EXTRA || {};

  function coordena(i) { return i.papel === 'coordenadora'; }

  /* "da UFG", "do IF Goiano": o artigo vem do nome por extenso (Instituto,
     Centro e Colégio são masculinos; Universidade, Faculdade e Fundação,
     femininas). Serve à frase ("pela"/"pelo") e ao rótulo dos links. */
  function feminino(i) {
    return !/^\s*(instituto|centro|col[eé]gio)\b/i.test(String(i.nome || ''));
  }

  /* As IES na ordem da rede: a coordenadora primeiro, depois as associadas
     pelo campo `ordem` (e, sem ele, pela sigla). */
  function ordenar(lista) {
    return lista.slice().sort(function (a, b) {
      var ca = coordena(a) ? 0 : 1, cb = coordena(b) ? 0 : 1;
      if (ca !== cb) return ca - cb;
      var oa = Number(a.ordem), ob = Number(b.ordem);
      if (isFinite(oa) && isFinite(ob) && oa !== ob) return oa - ob;
      return String(a.sigla || '').localeCompare(String(b.sigla || ''), 'pt-BR');
    });
  }

  /* "UFG", "UFG e URCA", "IF Goiano, URCA, UFRRJ, UNIFESP e UNISC". */
  function siglas(lista) {
    var s = lista.map(function (i) { return i.sigla; });
    if (s.length <= 1) return s.join('');
    return s.slice(0, -1).join(', ') + ' e ' + s[s.length - 1];
  }

  /* A frase: "Coordenada pela UFG, com IF Goiano, URCA, UFRRJ, UNIFESP e
     UNISC". A sigla da coordenadora vai em <strong>, no ciano da marca, o
     mesmo fio da caixa dela. Sem coordenadora declarada, só a lista. */
  function frase(ies) {
    var coord = ies.filter(coordena);
    var outras = ies.filter(function (i) { return !coordena(i); });
    var p = document.createElement('p');
    p.className = 'hgo-ies-frase';
    if (!coord.length) {
      p.textContent = siglas(ies);
      return p;
    }
    p.appendChild(document.createTextNode('Coordenada ' + (feminino(coord[0]) ? 'pela ' : 'pelo ')));
    var forte = document.createElement('strong');
    forte.textContent = siglas(coord);
    p.appendChild(forte);
    if (outras.length) p.appendChild(document.createTextNode(', com ' + siglas(outras)));
    return p;
  }

  /* A fileira das logos: uma lista, cada item uma caixa branca que é o
     link para o site da IES. O nome por extenso e o papel ficam no title
     (passar o mouse); a imagem é decorativa, porque o link já tem nome. */
  function fileira(ies) {
    var ul = document.createElement('ul');
    ul.className = 'hgo-ies-logos';
    /* Sem marcadores (list-style: none) o Safari deixa de anunciar a lista;
       o role a devolve. */
    ul.setAttribute('role', 'list');
    ul.setAttribute('aria-label', 'Instituições da rede');
    ies.forEach(function (i) {
      if (!i.logo) return;
      var li = document.createElement('li');
      li.className = 'hgo-ies-item' + (coordena(i) ? ' hgo-ies-coord' : '');
      var caixa;
      if (i.site) {
        caixa = document.createElement('a');
        caixa.href = i.site;
        caixa.target = '_blank';
        caixa.rel = 'noopener';
        caixa.setAttribute('aria-label', 'Site ' + (feminino(i) ? 'da ' : 'do ') + i.sigla);
      } else {
        caixa = document.createElement('span');
      }
      caixa.className = 'hgo-ies-caixa';
      caixa.title = (i.nome || i.sigla) + (coordena(i) ? ' (coordenadora)' : '');
      var img = document.createElement('img');
      img.src = i.logo;
      img.alt = '';
      img.decoding = 'async';
      caixa.appendChild(img);
      li.appendChild(caixa);
      ul.appendChild(li);
    });
    return ul;
  }

  window.CGT_HERO_EXTRA.instituicoes = {
    nome: 'As seis instituições',
    aplicar: function (hero, ctx) {
      var texto = hero.querySelector('.hgo-text');
      if (!texto) return;
      var velho = texto.querySelector('.hgo-ies');
      if (velho) velho.remove();
      var ies = ctx && ctx.r && Array.isArray(ctx.r.ies)
        ? ordenar(ctx.r.ies.filter(function (i) { return i && i.sigla; }))
        : [];
      if (ies.length) {
        var bloco = document.createElement('div');
        bloco.className = 'hgo-extra hgo-ies';
        bloco.appendChild(frase(ies));
        bloco.appendChild(fileira(ies));
        texto.appendChild(bloco);
      }
      /* O grid mudou de proporção e o canvas do globo pode ter mudado de
         caixa: o widget só remede no resize da janela. */
      var remedir = function () { window.dispatchEvent(new Event('resize')); };
      remedir();
      setTimeout(remedir, 700);
    }
  };
})();
