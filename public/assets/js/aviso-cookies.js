/**
 * aviso-cookies.js — a faixa que informa sobre armazenamento local.
 *
 * É AVISO, e não portão de consentimento. A diferença não é de estilo, é de
 * fato: o sistema não tem rastreador nenhum — sem Analytics, sem pixel, sem
 * mapa de calor. O que existe no navegador é sessão de login, o e-mail do link
 * de acesso e preferências de tela (tema, menu recolhido).
 *
 * Pela LGPD, armazenamento estritamente necessário e preferência definida pela
 * própria pessoa dispensam consentimento prévio; o que a lei exige é
 * transparência. Um banner com "Aceitar / Recusar" aqui seria teatro: não há o
 * que recusar, e recusar a sessão significaria não conseguir entrar. Pior,
 * ensinaria a pessoa a clicar em "aceitar" sem ler — que é o hábito que
 * esvazia o consentimento onde ele realmente importa.
 *
 * Some com um clique e não volta. A escolha fica em localStorage, que é
 * exatamente o mecanismo que a faixa descreve — se ela voltasse a cada visita,
 * seria a prova de que não guardamos nada, e um incômodo diário.
 */
(function () {
  'use strict';

  var CHAVE = 'cgt-aviso-armazenamento';

  // Já leu? Não insiste. O try/catch cobre navegador com armazenamento
  // bloqueado: ali a faixa aparece sempre, e é o comportamento honesto — sem
  // onde guardar a resposta, não há como saber que já foi lida.
  try {
    if (localStorage.getItem(CHAVE) === '1') return;
  } catch (e) { /* sem localStorage: mostra */ }

  function montar() {
    if (document.getElementById('cgt-aviso-cookies')) return;

    var css = document.createElement('style');
    css.textContent = [
      '#cgt-aviso-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;',
      'max-width:560px;margin:0 auto;padding:16px 18px;',
      'background:#0a1f45;color:#e8eefc;border-left:3px solid #A16207;border-radius:3px;',
      'box-shadow:0 6px 28px rgba(5,13,31,.34);',
      "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;",
      'font-size:13.5px;line-height:1.65;',
      'display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;}',
      '#cgt-aviso-cookies p{margin:0;flex:1 1 300px;min-width:0;}',
      '#cgt-aviso-cookies a{color:#9dc4ff;text-decoration:underline;text-underline-offset:2px;}',
      '#cgt-aviso-cookies a:hover{color:#c9def9;}',
      // 44px de alvo: é o mínimo para um toque não errar.
      '#cgt-aviso-cookies button{flex:0 0 auto;min-height:44px;padding:0 20px;',
      'border:1px solid #35548a;border-radius:2px;background:#16305a;color:#fff;',
      'font:600 13px/1 inherit;letter-spacing:.3px;cursor:pointer;}',
      '#cgt-aviso-cookies button:hover{background:#1e3f72;}',
      '#cgt-aviso-cookies button:focus-visible{outline:2px solid #A16207;outline-offset:2px;}',
      '@media(max-width:520px){#cgt-aviso-cookies{flex-direction:column;}',
      '#cgt-aviso-cookies button{width:100%;}}',
      '@media(prefers-reduced-motion:no-preference){',
      '#cgt-aviso-cookies{animation:cgt-sobe .28s ease-out;}',
      '@keyframes cgt-sobe{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}}'
    ].join('');
    document.head.appendChild(css);

    var caixa = document.createElement('aside');
    caixa.id = 'cgt-aviso-cookies';
    // `role=note` e não `alertdialog`: não interrompe, não prende o foco e não
    // exige resposta. Um diálogo modal aqui seria mentir sobre a urgência.
    caixa.setAttribute('role', 'note');
    caixa.setAttribute('aria-label', 'Aviso sobre armazenamento local');

    var texto = document.createElement('p');
    texto.innerHTML = 'Este sistema guarda no seu navegador apenas o necessário '
      + 'para funcionar: a sua sessão e as suas preferências de tela. '
      + '<strong>Não usamos rastreadores nem publicidade.</strong> '
      + '<a href="/privacidade">Saiba mais</a>.';

    var botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = 'Entendi';
    botao.addEventListener('click', function () {
      try { localStorage.setItem(CHAVE, '1'); } catch (e) { /* segue sem guardar */ }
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
