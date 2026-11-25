
(function () {
  'use strict';

  var CHAVE = 'cgt-aviso-armazenamento';

  try {
    if (localStorage.getItem(CHAVE) === '1') return;
  } catch (e) {  }

  function montar() {
    if (document.getElementById('cgt-aviso-cookies')) return;

    var t = window.CGT_T || function (s) { return s; };

    var caixa = document.createElement('aside');
    caixa.id = 'cgt-aviso-cookies';

    caixa.setAttribute('role', 'note');
    caixa.setAttribute('aria-label', t('Aviso sobre armazenamento local'));

    var texto = document.createElement('p');
    texto.innerHTML = t('Este sistema guarda no seu navegador apenas o necessário '
      + 'para funcionar: a sua sessão e as suas preferências de tela. '
      + '<strong>Não usamos rastreadores nem publicidade.</strong> '
      + '<a href="/privacidade">Saiba mais na Política de Privacidade</a>.');

    var botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = t('Entendi');
    botao.addEventListener('click', function () {
      try { localStorage.setItem(CHAVE, '1'); } catch (e) {  }
      caixa.remove();
    });

    caixa.appendChild(texto);
    caixa.appendChild(botao);
    document.body.appendChild(caixa);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montar);
  } else {
    montar();
  }
})();
