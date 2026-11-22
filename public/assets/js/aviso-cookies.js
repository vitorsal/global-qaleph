
(function () {
  'use strict';

  var CHAVE = 'cgt-aviso-armazenamento';

  try {
    if (localStorage.getItem(CHAVE) === '1') return;
  } catch (e) {  }

  function montar() {
    if (document.getElementById('cgt-aviso-cookies')) return;

    var css = document.createElement('style');
    css.textContent = [
      '#cgt-aviso-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;',
      'max-width:560px;margin:0 auto;padding:16px 18px;',
      'background:#0a1f45;color:#e8eefc;border-left:3px solid #A16207;border-radius:3px;',
      'box-shadow:0 6px 28px rgba(5,13,31,.34);',
      'font-family:var(--font-main);',
      'font-size:var(--fs-body);line-height:var(--lh-base);',
      'display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;}',
      '#cgt-aviso-cookies p{margin:0;flex:1 1 300px;min-width:0;}',
      '#cgt-aviso-cookies a{color:#9dc4ff;text-decoration:underline;text-underline-offset:2px;}',
      '#cgt-aviso-cookies a:hover{color:#c9def9;}',

      '#cgt-aviso-cookies button{flex:0 0 auto;min-height:44px;padding:0 20px;',
      'border:1px solid #35548a;border-radius:2px;background:#16305a;color:#fff;',
      'font-family:inherit;font-weight:600;font-size:var(--fs-body);line-height:1;letter-spacing:.3px;cursor:pointer;}',
      '#cgt-aviso-cookies button:hover{background:#1e3f72;}',
      '#cgt-aviso-cookies button:focus-visible{outline:2px solid #A16207;outline-offset:2px;}',
      '@media(max-width:520px){#cgt-aviso-cookies{flex-direction:column;}',
      '#cgt-aviso-cookies button{width:100%;}}',
      '@media(prefers-reduced-motion:no-preference){',
      '#cgt-aviso-cookies{animation:cgt-sobe .28s ease-out;}',
      '@keyframes cgt-sobe{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}}'
    ].join('');
    document.head.appendChild(css);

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
