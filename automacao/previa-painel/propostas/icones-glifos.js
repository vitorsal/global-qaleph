/* icones-glifos.js: proposta A, "Glifos mais precisos", para os ícones dos
   cartões do orçamento (11/10/2026), só na prévia local. Companheiro de
   icones-glifos.css; o mecanismo é o de icones.js (?icones=glifos), por
   cima da proposta B de títulos, a "Faixa de capítulo" (?titulos=bloco).

   O disco translúcido de 40px e o traço regular (uicons-regular-rounded,
   que o site já carrega) ficam como a B deixou. O que muda são os quatro
   glifos, trocados pelo que cada título diz, e o tamanho, de 18 para 20px:
     1. Orçamento da Rede: coins vira sack-dollar. A bolsa fechada é o
        orçamento inteiro, a soma; a pilha de moedas dizia "dinheiro miúdo"
        e era o desenho mais denso dos quatro.
     2. Distribuição por tema: sitemap vira chart-pie. O organograma dizia
        hierarquia; a pizza diz partes de um todo, que é o que o cartão
        mostra (cada tema com a sua parte do total).
     3. Cronograma orçamentário: calendar vira calendars. Um calendário
        dizia só "data"; a pilha de calendários diz vários exercícios, um
        atrás do outro, que é o que o cartão mostra (a parte de cada ano
        no total). O chart-gantt, o cronograma literal, ficou em segundo:
        é o desenho mais leve da biblioteca (um eixo e três traços),
        desequilibrava o peso dos quatro, e seria o segundo gráfico do
        cartão, cujo destaque já leva o chart-histogram. O calendar-lines
        (a agenda) foi o terceiro.
     4. Distribuição por instituição: building vira landmark-alt. O prédio
        de janelas dizia empresa; a cúpula com colunas diz instituição
        pública, universidade. O bank, parecido, já é o glifo do painel
        "Políticas públicas" na mesma página, e por isso ficou de fora.
   Cada glifo foi visto no disco a 18 e a 20px, nos dois temas, contra dois
   ou três candidatos (o ensaio está fora do repositório). A 20px os quatro
   ocupam metade do disco e o traço fica no mesmo peso entre eles.

   O JS só troca a classe do <i> que a B levou para o disco (ou que ainda
   está na etiqueta, se a seção for redesenhada antes de a B envolver):
   acha cada cartão pelo id (orc-quanto, orc-quem, orc-quando, orc-comite),
   tira a classe fi-*-* de hoje e põe a nova. Idempotente: um <i> que já
   tem o glifo novo fica como está. Nenhum <link> novo: a variante é a que
   a página já carrega, e não há svg nem imagem.

   Em produção a proposta é a troca dos quatro nomes nas chamadas de
   api.painel em public/redes/abertura-orcamento.js, em cinco lugares:
   icone('fi-rr-coins') aparece duas vezes (o cartão 1 com valores e o
   cartão único de "valores ainda não publicados"), e 'fi-rr-sitemap',
   'fi-rr-calendar' e 'fi-rr-building' uma vez cada; mais a regra de 20px
   do disco em abertura-orcamento.css, junto com a faixa da B.

   Nos três painéis "A Rede em números" ao redor do mapa a proposta
   entraria do mesmo jeito, pelo nome do glifo em public/redes/abertura.js:
   o das bolsas (fi-rr-graduation-cap) e o das políticas públicas
   (fi-rr-bank) já dizem o que o título diz e ficariam; o dos ODS leva o
   svg da roda no lugar do <i>, que o disco já comporta, e só subiria de 18
   para 20px (width e height do svg, na mesma regra do CSS companheiro). */
(function () {
  window.CGT_ORC_ICONES_EXTRA = window.CGT_ORC_ICONES_EXTRA || {};

  /* O glifo de cada cartão, pelo id do cartão; a classe orc-cN serve de
     reserva se um dia o id mudar. */
  var GLIFOS = {
    'orc-quanto': 'fi-rr-sack-dollar',
    'orc-quem': 'fi-rr-chart-pie',
    'orc-quando': 'fi-rr-calendars',
    'orc-comite': 'fi-rr-landmark-alt'
  };
  var POR_CLASSE = { 'orc-c1': 'orc-quanto', 'orc-c2': 'orc-quem', 'orc-c3': 'orc-quando', 'orc-c4': 'orc-comite' };

  function glifoDe(cartao) {
    if (GLIFOS[cartao.id]) return GLIFOS[cartao.id];
    for (var c in POR_CLASSE) {
      if (cartao.classList.contains(c)) return GLIFOS[POR_CLASSE[c]];
    }
    return null;
  }

  /* Troca a classe fi-*-* do <i> do cabeçalho pela do glifo novo, esteja
     ele no disco da faixa (depois da B) ou ainda na etiqueta; só nesses
     dois lugares, para não pegar outro <i> que um cabeçalho venha a ter
     (o filtro do painel das bolsas, na extensão). */
  function trocar(cartao) {
    var novo = glifoDe(cartao);
    var cab = cartao.querySelector('.ab-painel-cab');
    var i = cab ? cab.querySelector('.orc-cab-disco i.fi, .ab-painel-tag i.fi') : null;
    if (!novo || !i || i.classList.contains(novo)) return;
    Array.prototype.slice.call(i.classList).forEach(function (cls) {
      /* Qualquer variante da biblioteca (rr, sr, br, rs...), não só a de hoje. */
      if (/^fi-[a-z]{2}-/.test(cls)) i.classList.remove(cls);
    });
    i.classList.add(novo);
    i.setAttribute('aria-hidden', 'true');
  }

  window.CGT_ORC_ICONES_EXTRA.glifos = {
    nome: 'Glifos mais precisos',
    aplicar: function (raiz) {
      raiz.querySelectorAll('article.ab-painel').forEach(trocar);
    }
  };
})();
