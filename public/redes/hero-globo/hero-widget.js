/* ======================================================================
   CAPES global.edu — Hero Globo (widget integrável)
   API pública: window.CapesHeroGlobo.mount(containerEl, opts)

   Opções:
     dataBase:         '/redes/hero-globo/data/'       (onde estão world.json e audio/)
     logosBase:        '/assets/img/'            (caminho dos logos)
     hideNavbarSelector: '.top-navbar'           (CSS selector; null desabilita)
     audioVolume:      0.35
     audioEnabled:     true
     logos:            false                     (true traz a barra institucional)
     assinatura:       'Qaleph Tecnologia · global@qaleph.com' (o rodapé do hero)
     acao:             null                      ({ rotulo, id }: botão no fim do texto)

   As três últimas existem porque este hero deixou de ser de uma página só. A
   barra de logos é gov.br + CAPES + UFG + PRPG + SRI — as três últimas de UMA
   universidade, e cada rede que usa o sistema é de outra; a assinatura diz o
   setor que fez a página, que também não é o mesmo em toda parte. Quem monta
   o hero é que sabe de quem ele é. Os padrões são os da página /gaia, então
   quem já chamava `mount` sem essas opções continua vendo o que via.

   Requisitos:
     - Three.js r128 e topojson-client 3.x carregados automaticamente se ausentes.

   Retorno: { destroy() } pra desmontar e liberar recursos.
   ====================================================================== */

(function () {
  'use strict';

  if (window.CapesHeroGlobo) return;

  const DEFAULTS = {
    worldTopoUrl: '/assets/dados/world-110m.json',
    dataBase: '/redes/hero-globo/data/',
    logosBase: '/assets/img/',
    hideNavbarSelector: '.top-navbar',
    audioVolume: 0.35,
    audioEnabled: true,
    audioSrc: '/redes/hero-globo/data/audio/alvorada.mp3',
    videoEnabled: true,
    videoId: 'Yrg6n7b0ow0',
    // Os padroes eram os da pagina /gaia de antes da separacao: logos ligadas e
    // assinatura da DAF/PRPG. Isso virou armadilha — o unico chamador de hoje
    // passa `logos:false` e a assinatura da Qaleph, e quem esquecesse de passar
    // veria a marca de UMA universidade na porta de entrada do cliente, mais
    // cinco arquivos de logo que nem estao neste repositorio. O padrao agora e'
    // o que vale em toda parte: quem fez e administra o sistema, e o endereco
    // para onde escrever. O mesmo par do rodape dos e-mails e da sidebar.
    logos: false,
    assinatura: 'Qaleph Tecnologia &middot; '
      + '<a href="mailto:global@qaleph.com" style="color:inherit;">global@qaleph.com</a>',
    acao: null
  };

  // Logos: mapa lógico → nome real do arquivo em logosBase
  const LOGO_FILES = {
    gov:             'Gov.br_logo.png',
    capes:           'logo-original-preta.svg',
    ufg:             'UFG_preto_1.svg',
    prpg:            'PRPG.svg',
    sri:             'SRI.svg',
    capesGlobal:     'capes-global.svg',
    capesGlobalName: 'capes-global-name.svg'
  };

  const THREE_CDN     = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const TOPOJSON_CDN  = 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js';

  // =====================================================================
  // CSS: todos os seletores prefixados com .hgo-root pra evitar conflitos
  // =====================================================================
  const CSS = `
.hgo-root {
  --bg-deep:        #050d1f;
  --bg-mid:         #0a1f45;
  --bg-accent:      #1a3a6e;
  --primary-blue:   #42A5F5;
  --accent-cyan:    #7dcfff;
  --text-primary:   #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.9);
  --text-subtle:    rgba(255, 255, 255, 0.4);

  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 600px;
  background: radial-gradient(ellipse at center, var(--bg-accent) 0%, var(--bg-mid) 50%, var(--bg-deep) 100%);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: var(--text-primary);
}
.hgo-root *, .hgo-root *::before, .hgo-root *::after { box-sizing: border-box; }

.hgo-root .hgo-stars {
  position: absolute; inset: 0; pointer-events: none;
  background-image:
    radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.4), transparent),
    radial-gradient(1px 1px at 60% 70%, rgba(255,255,255,0.3), transparent),
    radial-gradient(1px 1px at 80% 20%, rgba(255,255,255,0.5), transparent),
    radial-gradient(1px 1px at 40% 80%, rgba(255,255,255,0.3), transparent),
    radial-gradient(1px 1px at 15% 60%, rgba(255,255,255,0.4), transparent),
    radial-gradient(1px 1px at 90% 50%, rgba(255,255,255,0.3), transparent);
}

.hgo-root .hgo-logos-bar {
  position: fixed; top: 0; left: 0; right: 0;
  z-index: 50;
  display: flex; align-items: center; gap: 28px;
  padding: 20px 48px; flex-wrap: wrap;
  background: linear-gradient(to bottom,
    rgba(5, 13, 31, 0.85) 0%,
    rgba(10, 31, 69, 0.55) 55%,
    rgba(10, 31, 69, 0) 100%);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  transition: opacity 0.35s ease, transform 0.35s ease;
}
.hgo-logos-bar.hgo-logos-hidden {
  opacity: 0 !important;
  transform: translateY(-100%) !important;
  pointer-events: none !important;
}
.hgo-root .hgo-logo-slot {
  display: flex; align-items: center; justify-content: center;
  height: 44px;
}
.hgo-root .hgo-logo-img {
  height: 44px; width: auto; object-fit: contain;
  filter: brightness(0) invert(1);
  border: 0;
}
.hgo-root .hgo-logo-img.hgo-l-gov   { height: 35.2px; }
.hgo-root .hgo-logo-img.hgo-l-capes { height: 55.66px; }
.hgo-root .hgo-logo-img.hgo-l-ufg   { height: 48.4px; }
.hgo-root .hgo-logo-img.hgo-l-prpg  { height: 39.6px; }
.hgo-root .hgo-logo-img.hgo-l-sri   { height: 39.6px; }

.hgo-root .hgo-content {
  position: relative; z-index: 5; flex: 1;
  display: grid; grid-template-columns: 1.3fr 1fr;
  align-items: center; padding: 0 48px 80px; gap: 40px;
}
.hgo-root .hgo-globe-wrap {
  position: relative; width: 100%; height: 100%;
  min-height: 420px;
  display: flex; align-items: center; justify-content: center;
}
.hgo-root canvas.hgo-canvas {
  width: 100%; height: 100%;
  max-width: 640px; max-height: 640px;
  display: block; cursor: grab; touch-action: none;
}
.hgo-root canvas.hgo-canvas:active { cursor: grabbing; }

.hgo-root .hgo-globe-hint {
  position: absolute; bottom: 8px; left: 50%;
  transform: translateX(-50%);
  font-size: 11px; color: var(--text-subtle);
  letter-spacing: 0.5px; pointer-events: none;
  white-space: nowrap; transition: opacity 1s ease;
}
.hgo-root .hgo-globe-hint.hgo-hide { opacity: 0; }

.hgo-root .hgo-text {
  display: flex; flex-direction: column; gap: 20px; max-width: 520px;
}
.hgo-root .hgo-project-logo {
  display: flex; align-items: center; gap: 14px; margin-bottom: 4px;
}
.hgo-root .hgo-ge-icon {
  width: 103.68px; height: auto; display: block;
  filter: brightness(1.6) saturate(1.3);
}
.hgo-root .hgo-project-title {
  line-height: 0; margin: 0; padding: 0;
  font-size: inherit; font-weight: inherit;
}
.hgo-root .hgo-project-title-img {
  width: 100%; max-width: 480px; height: auto; display: block;
  filter: brightness(1.8) saturate(1.3);
}
/* O nome da rede (rede(), chamado pela abertura quando o doc da rede chega)
   e a fileira de fatos (fatos()): as regras de .hgo-com-rede, no fim deste
   CSS, depois de todas as media queries do widget. */
.hgo-root .hgo-tagline {
  font-size: clamp(14px, 1.2vw, 17px);
  font-weight: 400; line-height: 1.55;
  color: var(--text-secondary);
  margin: 0;
}
.hgo-root .hgo-tagline + .hgo-tagline { margin-top: 8px; }

/* Ação do hero (opts.acao), no alto e à esquerda dos controles do player.
   Vidro sobre o céu: o azul do sistema não existe neste fundo — sobre
   #050d1f ele some —, então a tinta vem do próprio hero, e a borda ciano é a
   mesma que marca o globo. A altura é a dos botões redondos ao lado: 40px,
   para os três pousarem na mesma linha. */
.hgo-root .hgo-cta {
  position: fixed; top: 20px; right: var(--hgo-acao-right, 20px);
  z-index: 60;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  height: 40px; padding: 0 22px;
  border: 1.5px solid rgba(125, 207, 255, 0.55);
  border-radius: 999px;
  background: rgba(66, 165, 245, 0.16);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  color: var(--text-primary);
  font-family: inherit; font-size: 13px; font-weight: 600;
  letter-spacing: 0.02em; cursor: pointer;
  transition: background 0.25s ease, border-color 0.25s ease, opacity 0.35s ease, transform 0.35s ease;
}
.hgo-root .hgo-cta:hover {
  background: rgba(66, 165, 245, 0.3);
  border-color: var(--accent-cyan);
}
.hgo-root .hgo-cta:focus-visible { outline: 2px solid var(--accent-cyan); outline-offset: 3px; }
/* Some junto com os controles quando o hero sai de vista, pela mesma razão
   que eles somem: a partir dali quem manda é a navbar da página. */
.hgo-cta.hgo-audio-hidden {
  opacity: 0 !important;
  transform: translateY(-100%) !important;
  pointer-events: none !important;
  /* "opacity: 0" esconde do olho e NAO do teclado: sem isto o botao sai da
     tela e continua no tab order, e quem navega por teclado tabula por um
     controle invisivel. "pointer-events" resolve so o mouse.
     O atraso de 0.35s -- a mesma duracao do fade -- faz a visibilidade virar
     DEPOIS da animacao, entao o sumico continua suave. Na volta, a regra base
     nao anima "visibility", e o botao reaparece na hora. */
  visibility: hidden !important;
  transition: opacity 0.35s ease, transform 0.35s ease, visibility 0s linear 0.35s !important;
}

.hgo-root .hgo-scroll-hint {
  position: absolute; bottom: 30px; left: 50%;
  transform: translateX(-50%);
  width: 44px; height: 44px;
  border: 1.5px solid rgba(255,255,255,0.4);
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  animation: hgo-bounce 2s infinite;
  z-index: 10;
}
.hgo-root .hgo-scroll-hint svg { width: 18px; height: 18px; stroke: rgba(255,255,255,0.7); }
@keyframes hgo-bounce {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50%      { transform: translateX(-50%) translateY(6px); }
}

.hgo-root .hgo-audio-toggle {
  position: fixed; top: 20px; right: 20px;
  width: 40px; height: 40px;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  background: rgba(10, 31, 69, 0.5);
  color: rgba(255, 255, 255, 0.95);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  padding: 0; z-index: 60;
  transition: border-color 0.25s ease, background 0.25s ease, color 0.25s ease, opacity 0.35s ease, transform 0.35s ease;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font: inherit;
}
.hgo-audio-toggle.hgo-audio-hidden {
  opacity: 0 !important;
  transform: translateY(-100%) !important;
  pointer-events: none !important;
  /* "opacity: 0" esconde do olho e NAO do teclado: sem isto o botao sai da
     tela e continua no tab order, e quem navega por teclado tabula por um
     controle invisivel. "pointer-events" resolve so o mouse.
     O atraso de 0.35s -- a mesma duracao do fade -- faz a visibilidade virar
     DEPOIS da animacao, entao o sumico continua suave. Na volta, a regra base
     nao anima "visibility", e o botao reaparece na hora. */
  visibility: hidden !important;
  transition: opacity 0.35s ease, transform 0.35s ease, visibility 0s linear 0.35s !important;
}
.hgo-root .hgo-audio-toggle:hover {
  border-color: rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.hgo-root .hgo-audio-toggle svg { width: 18px; height: 18px; }
.hgo-root .hgo-audio-toggle .hgo-icon-unmuted { display: none; }
.hgo-root .hgo-audio-toggle.hgo-playing .hgo-icon-muted { display: none; }
.hgo-root .hgo-audio-toggle.hgo-playing .hgo-icon-unmuted { display: block; }

/* Créditos da música (marquee discreto) — só visível quando tocando */
.hgo-root .hgo-audio-credits {
  position: fixed; top: 68px; right: 20px;
  width: 280px; height: 16px;
  overflow: hidden;
  pointer-events: none;
  z-index: 59;
  opacity: 0;
  transition: opacity 0.5s ease, transform 0.35s ease;
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 18%, #000 82%, transparent 100%);
          mask-image: linear-gradient(to right, transparent 0, #000 18%, #000 82%, transparent 100%);
}
.hgo-root .hgo-audio-toggle.hgo-playing ~ .hgo-audio-credits { opacity: 0.65; }
.hgo-root .hgo-audio-toggle.hgo-audio-hidden ~ .hgo-audio-credits {
  opacity: 0 !important;
  transform: translateY(-100%);
}
.hgo-root .hgo-audio-credits-track {
  display: flex; width: max-content;
  animation: hgo-credits-scroll 32s linear infinite;
}
.hgo-root .hgo-audio-credits-track span {
  font-size: 10px;
  letter-spacing: 0.04em;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.95);
  white-space: nowrap;
  padding-right: 80px;
}
@keyframes hgo-credits-scroll {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}

.hgo-root .hgo-video-toggle {
  position: fixed; top: 20px; right: 72px;
  width: 40px; height: 40px;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  background: rgba(10, 31, 69, 0.5);
  color: rgba(255, 255, 255, 0.95);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  padding: 0; z-index: 60;
  transition: border-color 0.25s ease, background 0.25s ease, color 0.25s ease, opacity 0.35s ease, transform 0.35s ease;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font: inherit;
}
.hgo-root .hgo-video-toggle.hgo-no-audio { right: 20px; }
.hgo-video-toggle.hgo-audio-hidden {
  opacity: 0 !important;
  transform: translateY(-100%) !important;
  pointer-events: none !important;
  /* "opacity: 0" esconde do olho e NAO do teclado: sem isto o botao sai da
     tela e continua no tab order, e quem navega por teclado tabula por um
     controle invisivel. "pointer-events" resolve so o mouse.
     O atraso de 0.35s -- a mesma duracao do fade -- faz a visibilidade virar
     DEPOIS da animacao, entao o sumico continua suave. Na volta, a regra base
     nao anima "visibility", e o botao reaparece na hora. */
  visibility: hidden !important;
  transition: opacity 0.35s ease, transform 0.35s ease, visibility 0s linear 0.35s !important;
}
.hgo-root .hgo-video-toggle:hover {
  border-color: rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.hgo-root .hgo-video-toggle svg { width: 20px; height: 20px; }
.hgo-root .hgo-video-toggle .hgo-icon-stop { display: none; }
.hgo-root .hgo-video-toggle.hgo-video-playing .hgo-icon-play { display: none; }
.hgo-root .hgo-video-toggle.hgo-video-playing .hgo-icon-stop { display: block; }

/* Painel de vídeo inline: ocupa a coluna direita do hero (desktop) */
/* Curva de easing compartilhada: fluida, com leve overshoot suave */
.hgo-video-modal {
  position: absolute; top: 0; right: 0; bottom: 0;
  width: 50%;
  z-index: 50;
  display: flex; align-items: center; justify-content: center;
  padding: 120px 40px 80px;
  background: linear-gradient(to left, rgba(5, 15, 35, 0.96) 55%, rgba(5, 15, 35, 0));
  box-sizing: border-box;
  opacity: 0;
  visibility: hidden;
  transform: translateX(40px) scale(0.94);
  transform-origin: center right;
  transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.7s cubic-bezier(0.22, 1, 0.36, 1),
              visibility 0s linear 0.6s;
}
.hgo-video-modal.hgo-video-open {
  opacity: 1;
  visibility: visible;
  transform: translateX(0) scale(1);
  transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.65s cubic-bezier(0.22, 1, 0.36, 1),
              visibility 0s linear 0s;
}
.hgo-video-backdrop { display: none; }
.hgo-video-dialog {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.6);
  transform: scale(0.88);
  opacity: 0;
  transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1),
              opacity 0.5s ease-out;
}
.hgo-video-modal.hgo-video-open .hgo-video-dialog {
  transform: scale(1);
  opacity: 1;
  transition-delay: 0.08s;
}
.hgo-video-frame { width: 100%; height: 100%; }
.hgo-video-frame iframe { width: 100%; height: 100%; border: 0; display: block; }
.hgo-video-close {
  position: absolute; top: -46px; right: 0;
  width: 36px; height: 36px;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  padding: 0;
  transition: border-color 0.2s, background 0.2s, opacity 0.45s ease;
  z-index: 2;
  opacity: 0;
}
.hgo-video-modal.hgo-video-open .hgo-video-close {
  opacity: 1;
  transition-delay: 0.25s;
}
.hgo-video-close:hover { border-color: #fff; background: rgba(255, 255, 255, 0.15); }
.hgo-video-close svg { width: 18px; height: 18px; }

/* Transições suaves em todos os elementos do hero que se movem/redimensionam */
.hgo-root .hgo-content {
  transition: padding 0.6s cubic-bezier(0.22, 1, 0.36, 1),
              gap 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.hgo-root .hgo-globe-wrap {
  transition: min-height 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.hgo-root canvas.hgo-canvas {
  transition: max-width 0.6s cubic-bezier(0.22, 1, 0.36, 1),
              max-height 0.6s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.hgo-root .hgo-project-title-img {
  transition: max-width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.hgo-root .hgo-tagline {
  transition: font-size 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.hgo-root .hgo-scroll-hint {
  transition: opacity 0.4s ease, transform 0.35s ease;
}

/* Quando o vídeo está aberto:
   - ESQUERDA (50%): só o globo
   - DIREITA (50%): texto reduzido no topo (~30%) + modal do vídeo embaixo (~70%) */
.hgo-root.hgo-video-mode .hgo-content {
  grid-template-columns: 1fr 1fr;
  gap: 32px;
}
.hgo-root.hgo-video-mode .hgo-globe-wrap { min-height: 420px; }
.hgo-root.hgo-video-mode canvas.hgo-canvas { max-width: 480px; max-height: 480px; }
.hgo-root.hgo-video-mode .hgo-text {
  max-width: 100%;
  align-self: start;
  gap: 10px;
  padding-top: 110px;
}
.hgo-root.hgo-video-mode .hgo-ge-icon { width: 72px; }
.hgo-root.hgo-video-mode .hgo-project-title-img { max-width: 220px; }
.hgo-root.hgo-video-mode .hgo-tagline { font-size: 12px; line-height: 1.5; }
.hgo-root.hgo-video-mode .hgo-scroll-hint { opacity: 0; pointer-events: none; }

/* Modal ocupa ~70% da altura na metade direita (abaixo do texto) */
.hgo-root.hgo-video-mode .hgo-video-modal {
  top: 30%;
  padding: 0 40px 40px;
}

.hgo-root .hgo-signature {
  position: absolute; bottom: 20px; right: 24px;
  font-size: 11px; letter-spacing: 1.2px;
  text-transform: uppercase;
  color: var(--text-secondary);
  font-weight: 500;
  z-index: 10; pointer-events: none; user-select: none;
}

/* Navbar do destino: pinada no topo, aparece quando o hero sai da tela */
.hgo-navbar-ready {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  z-index: 1000 !important;
  transition: transform 0.35s ease, opacity 0.35s ease !important;
}
.hgo-navbar-hidden {
  transform: translateY(-100%) !important;
  opacity: 0 !important;
  pointer-events: none !important;
}

/* Notebooks 14-17": descer levemente o globo para equilibrar com o texto */
@media (min-width: 901px) and (max-height: 1080px) {
  .hgo-root canvas.hgo-canvas { transform: translateY(40px); }
}

@media (max-width: 1280px) {
  .hgo-root .hgo-logos-bar { padding: 24px 32px; gap: 20px; }
  .hgo-root .hgo-content   { padding: 0 32px 60px; gap: 24px; }
  .hgo-root .hgo-project-title-img { max-width: 400px; }
  .hgo-root .hgo-logo-img { height: 38px; }
  .hgo-root .hgo-logo-img.hgo-l-gov   { height: 30.4px; }
  .hgo-root .hgo-logo-img.hgo-l-capes { height: 48.07px; }
  .hgo-root .hgo-logo-img.hgo-l-ufg   { height: 41.8px; }
  .hgo-root .hgo-logo-img.hgo-l-prpg  { height: 34.2px; }
  .hgo-root .hgo-logo-img.hgo-l-sri   { height: 34.2px; }
}

@media (max-width: 900px) {
  .hgo-root .hgo-content {
    grid-template-columns: 1fr;
    padding: 110px 32px 70px; gap: 16px;
    justify-items: center; text-align: center;
  }
  .hgo-root .hgo-text { align-items: center; text-align: center; max-width: 100%; }
  /* Os 110px de cima abrem espaço para a barra de logos, que é fixa. Sem ela,
     seriam 110px de nada no alto da tela. */
  .hgo-root.hgo-sem-logos .hgo-content { padding-top: 48px; }
  .hgo-root .hgo-globe-wrap { min-height: 300px; }
  .hgo-root canvas.hgo-canvas { max-width: 420px; max-height: 420px; }
  .hgo-root .hgo-logos-bar { justify-content: center; padding: 24px; }

  /* Botões posicionados ABAIXO da barra de logos (que ocupa ~96px a partir do topo) */
  .hgo-root .hgo-audio-toggle {
    right: 16px; top: 100px;
    width: 32px; height: 32px;
    border-width: 1px;
  }
  .hgo-root .hgo-audio-toggle svg { width: 14px; height: 14px; }
  .hgo-root .hgo-audio-credits {
    top: 138px; right: 16px; width: 220px;
  }
  .hgo-root .hgo-video-toggle {
    right: 56px; top: 100px;
    width: 32px; height: 32px;
    border-width: 1px;
  }
  .hgo-root .hgo-video-toggle.hgo-no-audio { right: 16px; }
  .hgo-root .hgo-video-toggle svg { width: 16px; height: 16px; }
  .hgo-root .hgo-cta {
    top: 100px; right: var(--hgo-acao-right-mob, 16px);
    height: 32px; padding: 0 16px;
    border-width: 1px; font-size: 12.5px;
  }

  /* Os 100px acima também contam com a barra de logos. Sem ela, os controles
     e a ação sobem para o alto, e os créditos da trilha acompanham. */
  .hgo-root.hgo-sem-logos .hgo-audio-toggle,
  .hgo-root.hgo-sem-logos .hgo-video-toggle,
  .hgo-root.hgo-sem-logos .hgo-cta { top: 16px; }
  .hgo-root.hgo-sem-logos .hgo-audio-credits { top: 54px; }

  /* Em telas estreitas: vídeo inline ACIMA do globo, empurrando o conteúdo para baixo */
  .hgo-root.hgo-video-mode {
    height: auto;
    min-height: 100vh;
  }
  .hgo-video-modal {
    position: relative !important;
    top: auto; right: auto; bottom: auto; left: auto;
    width: 100% !important;
    order: 1;
    padding: 0 16px;
    background: transparent;
    z-index: 40;
    max-height: 0;
    margin: 0;
    overflow: hidden;
    opacity: 0;
    visibility: hidden;
    transform: none;
    transition: max-height 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                margin 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                padding 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.45s ease,
                visibility 0s linear 0.6s;
  }
  .hgo-video-modal.hgo-video-open {
    max-height: 560px;
    margin-top: 108px;  /* clearance da logos-bar fixa */
    padding: 0 16px 16px;
    opacity: 1;
    visibility: visible;
    transition: max-height 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                margin 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                padding 0.6s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.5s ease,
                visibility 0s linear 0s;
  }
  .hgo-video-backdrop { display: none; }
  .hgo-video-dialog {
    max-width: 100%;
    transform: scale(0.94);
    opacity: 0;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.4s ease;
  }
  .hgo-video-modal.hgo-video-open .hgo-video-dialog {
    transform: scale(1);
    opacity: 1;
    transition-delay: 0.1s;
  }
  /* Fechar fica dentro da caixa (não há espaço negativo acima no mobile) */
  .hgo-video-close {
    top: 8px; right: 8px;
    width: 32px; height: 32px;
    background: rgba(0, 0, 0, 0.65);
    z-index: 3;
  }
  .hgo-video-close svg { width: 16px; height: 16px; }

  /* Conteúdo vem depois do vídeo (empurrado para baixo) */
  .hgo-content { order: 2; }

  .hgo-root.hgo-video-mode .hgo-content {
    padding: 20px 32px 70px !important;
    grid-template-columns: 1fr;
  }
  .hgo-root.hgo-video-mode .hgo-globe-wrap { min-height: 300px; }
  .hgo-root.hgo-video-mode canvas.hgo-canvas { max-width: 420px; max-height: 420px; }
}

@media (max-width: 600px) {
  .hgo-root { min-height: 560px; }
  .hgo-root .hgo-logos-bar {
    padding: 20px 16px; gap: 14px;
    justify-content: center; flex-wrap: wrap;
  }
  .hgo-root .hgo-logo-slot { height: 34px; }
  .hgo-root .hgo-logo-img { height: 30px; }
  .hgo-root .hgo-logo-img.hgo-l-gov   { height: 24px; }
  .hgo-root .hgo-logo-img.hgo-l-capes { height: 37.95px; }
  .hgo-root .hgo-logo-img.hgo-l-ufg   { height: 33px; }
  .hgo-root .hgo-logo-img.hgo-l-prpg  { height: 27px; }
  .hgo-root .hgo-logo-img.hgo-l-sri   { height: 27px; }
  .hgo-root .hgo-content { padding: 100px 20px 70px; gap: 12px; }
  .hgo-root .hgo-globe-wrap { min-height: 240px; }
  .hgo-root canvas.hgo-canvas { max-width: 320px; max-height: 320px; }
  .hgo-root .hgo-project-logo { justify-content: center; }
  .hgo-root .hgo-ge-icon { width: 77.76px; }
  .hgo-root .hgo-project-title-img { max-width: 280px; }
  .hgo-root .hgo-tagline { font-size: 13px; line-height: 1.5; }
  .hgo-root .hgo-scroll-hint { width: 38px; height: 38px; bottom: 20px; }
  .hgo-root .hgo-globe-hint { font-size: 10px; }
  .hgo-root .hgo-signature { font-size: 8.8px; bottom: 12px; right: 14px; letter-spacing: 0.8px; }
  /* Em 600px, clearance menor para o vídeo (logos-bar ~78-88px) */
  .hgo-video-modal.hgo-video-open {
    margin-top: 96px;
    max-height: 440px;
  }
  .hgo-video-close { top: 6px; right: 6px; width: 28px; height: 28px; }
  .hgo-video-close svg { width: 14px; height: 14px; }

  /* Botões logo abaixo da barra de logos (~78px em 600px) */
  .hgo-root .hgo-audio-toggle {
    right: 12px; top: 86px;
    width: 28px; height: 28px;
  }
  .hgo-root .hgo-audio-toggle svg { width: 12px; height: 12px; }
  .hgo-root .hgo-audio-credits {
    top: 120px; right: 12px; width: 180px;
  }
  .hgo-root .hgo-audio-credits-track span { font-size: 9px; padding-right: 60px; }
  .hgo-root .hgo-video-toggle {
    right: 48px; top: 86px;
    width: 28px; height: 28px;
  }
  .hgo-root .hgo-video-toggle.hgo-no-audio { right: 12px; }
  .hgo-root .hgo-video-toggle svg { width: 14px; height: 14px; }
}

@media (max-width: 380px) {
  .hgo-root .hgo-logos-bar { gap: 10px; }
  .hgo-root .hgo-logo-img { height: 26px; }
  .hgo-root .hgo-logo-img.hgo-l-gov   { height: 20.8px; }
  .hgo-root .hgo-logo-img.hgo-l-capes { height: 32.89px; }
  .hgo-root .hgo-logo-img.hgo-l-ufg   { height: 28.6px; }
  .hgo-root .hgo-logo-img.hgo-l-prpg  { height: 23.4px; }
  .hgo-root .hgo-logo-img.hgo-l-sri   { height: 23.4px; }
  .hgo-root canvas.hgo-canvas { max-width: 260px; max-height: 260px; }
  .hgo-root .hgo-project-title-img { max-width: 240px; }
}

/* =====================================================================
   A abertura de uma REDE (.hgo-com-rede, posta por rede()): o nome da rede
   como título da página e a fileira de fatos (fatos()). Escolhida pelo
   gestor da Rede GAIA em 11/10/2026 entre cinco propostas e uma
   combinação (automacao/previa-painel/propostas/hero-*.css; esta é a
   "combinada": a base da B, "A Rede em números", com o lockup da A,
   "Nome-manchete"). Fica depois de todas as media queries do widget, com
   uma classe a mais de especificidade (.hgo-root.hgo-com-rede), para
   valer sobre elas em qualquer largura; o modo vídeo leva as duas.

   De 901px para cima: a grade vira duas colunas iguais num quadro de até
   1760px centrado (a 2560px, com 1200px de altura ou mais, duas colunas
   de 760px com 96px entre elas e o globo a 760px); a coluna de texto vai a
   760px. O lockup: a folha (o ícone do programa, que encabeçava a coluna)
   à esquerda e, à direita, o nome a clamp(56px, 5vw, 112px) (72px a 1440,
   96px a 1920, 112px a 2560; Inter 800) com o nome por extenso logo
   abaixo, no ciano. A marca CAPES Global, assinatura do programa, a 240px.
   Os parágrafos a 17-18px. A fileira de fatos: cabeça de uma linha, quatro
   colunas com fio de 1px em cima, número em ciano e rótulo em caixa alta;
   some abaixo de 900px (ali o espaço não sobra) e com o vídeo aberto. O
   bloco inteiro na Inter, a fonte do resto do site; se ela não carregar,
   vale a pilha do widget.
   ===================================================================== */
.hgo-root.hgo-com-rede .hgo-text {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
/* O lockup: folha, nome e nome por extenso. */
.hgo-root.hgo-com-rede .hgo-rede {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: auto auto;
  column-gap: clamp(18px, 1.4vw, 30px);
  row-gap: clamp(10px, 0.65vw, 16px);
  align-items: center;
}
.hgo-root.hgo-com-rede .hgo-project-logo {
  grid-column: 1;
  grid-row: 1 / span 2;
  align-self: center;
  margin: 0;
}
.hgo-root.hgo-com-rede .hgo-ge-icon { width: clamp(72px, 5.6vw, 128px); }
.hgo-root.hgo-com-rede .hgo-rede-nome {
  grid-column: 2;
  grid-row: 1;
  align-self: end;
  margin: 0;
  font-size: clamp(56px, 5vw, 112px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  overflow-wrap: anywhere;
  text-wrap: balance;
}
.hgo-root.hgo-com-rede .hgo-rede-completo {
  grid-column: 2;
  grid-row: 2;
  align-self: start;
  margin: 0;
  max-width: 34ch;
  font-size: clamp(20px, 1.2vw, 24px);
  font-weight: 500;
  line-height: 1.3;
  color: var(--accent-cyan);
  text-wrap: balance;
}
/* A marca, assinatura do programa, e os parágrafos numa coluna. */
.hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 240px; }
.hgo-root.hgo-com-rede .hgo-tagline {
  font-size: clamp(17px, 0.92vw, 18px);
  line-height: 1.6;
  text-wrap: pretty;
}

/* Duas colunas iguais, centradas, de 901px para cima; a fileira de fatos. */
@media (min-width: 901px) {
  .hgo-root.hgo-com-rede .hgo-content {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 56px;
    padding: 48px 48px 72px;
    width: 100%;
    max-width: 1760px;
    margin: 0 auto;
  }
  .hgo-root.hgo-com-rede .hgo-text {
    max-width: 760px;
    gap: clamp(20px, 1.35vw, 32px);
  }
  .hgo-root.hgo-com-rede .hgo-fatos { margin: 8px 0 0; padding: 0; }
  .hgo-root.hgo-com-rede .hgo-fatos-cabeca {
    margin: 0 0 12px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: 0.02em;
    color: rgba(255, 255, 255, 0.7);
  }
  .hgo-root.hgo-com-rede .hgo-fatos-lista {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(min-content, 1fr));
    gap: 12px 20px;
  }
  .hgo-root.hgo-com-rede .hgo-fato {
    min-width: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.2);
    padding-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .hgo-root.hgo-com-rede .hgo-fato-num {
    font-size: clamp(32px, 2vw, 40px);
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.02em;
    color: var(--accent-cyan);
    white-space: nowrap;
  }
  /* O "R$" e o "mi" a 0,45 do corpo, com color: inherit, porque o
     style-global.css pinta todo <small> no cinza médio do site. */
  .hgo-root.hgo-com-rede .hgo-fato-num small,
  .hgo-root.hgo-com-rede .hgo-fato-num abbr {
    font-size: 0.45em;
    font-weight: 700;
    letter-spacing: 0;
    color: inherit;
    text-decoration: none;
    border: 0;
  }
  .hgo-root.hgo-com-rede .hgo-fato-rotulo {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.78);
  }
}
/* De 1281px a 1800px a coluna para antes do botão de Libras, fixo na borda
   direita a meia altura. */
@media (min-width: 1281px) and (max-width: 1800px) {
  .hgo-root.hgo-com-rede .hgo-content { gap: 48px; padding: 48px 84px 72px 40px; }
}
/* Telas largas: duas colunas de 760px, centradas; o globo cresce. */
@media (min-width: 2200px) and (min-height: 1200px) {
  .hgo-root.hgo-com-rede .hgo-content {
    max-width: 1880px;
    grid-template-columns: minmax(0, 760px) minmax(0, 760px);
    justify-content: center;
    gap: 96px;
  }
  .hgo-root.hgo-com-rede canvas.hgo-canvas { max-width: 760px; max-height: 760px; }
  .hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 260px; }
  .hgo-root.hgo-com-rede .hgo-tagline { font-size: 19px; }
  .hgo-root.hgo-com-rede .hgo-fatos-cabeca { font-size: 14px; }
  .hgo-root.hgo-com-rede .hgo-fato-rotulo { font-size: 14px; }
}
/* Telas baixas (notebooks de 1366x768): o conjunto compacto. */
@media (min-width: 1281px) and (max-height: 820px) {
  .hgo-root.hgo-com-rede .hgo-content { padding-top: 44px; padding-bottom: 64px; }
  .hgo-root.hgo-com-rede .hgo-text { gap: 14px; }
  .hgo-root.hgo-com-rede .hgo-ge-icon { width: 72px; }
  .hgo-root.hgo-com-rede .hgo-rede { column-gap: 16px; row-gap: 6px; }
  .hgo-root.hgo-com-rede .hgo-rede-nome { font-size: 64px; }
  .hgo-root.hgo-com-rede .hgo-rede-completo { font-size: 17px; }
  .hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 220px; }
  .hgo-root.hgo-com-rede .hgo-tagline { font-size: 15px; line-height: 1.5; }
  .hgo-root.hgo-com-rede .hgo-fatos { margin-top: 4px; }
  .hgo-root.hgo-com-rede .hgo-fatos-cabeca { margin-bottom: 8px; font-size: 12px; }
  .hgo-root.hgo-com-rede .hgo-fato { padding-top: 10px; gap: 4px; }
  .hgo-root.hgo-com-rede .hgo-fato-num { font-size: 28px; }
  .hgo-root.hgo-com-rede .hgo-fato-rotulo { font-size: 12px; letter-spacing: 0.06em; }
}
/* De 901px a 1280px: a coluna estreita, os cartões numa linha. */
@media (min-width: 901px) and (max-width: 1280px) {
  .hgo-root.hgo-com-rede .hgo-content { gap: 28px; padding: 44px 72px 56px 32px; }
  .hgo-root.hgo-com-rede .hgo-text { gap: 14px; }
  .hgo-root.hgo-com-rede .hgo-ge-icon { width: 72px; }
  .hgo-root.hgo-com-rede .hgo-rede { column-gap: 16px; row-gap: 6px; }
  .hgo-root.hgo-com-rede .hgo-rede-nome { font-size: 56px; }
  .hgo-root.hgo-com-rede .hgo-rede-completo { font-size: 17px; }
  .hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 200px; }
  .hgo-root.hgo-com-rede .hgo-tagline { font-size: 16px; line-height: 1.55; }
  .hgo-root.hgo-com-rede .hgo-fatos { margin-top: 2px; }
  .hgo-root.hgo-com-rede .hgo-fatos-cabeca { margin-bottom: 8px; font-size: 12px; }
  .hgo-root.hgo-com-rede .hgo-fatos-lista { gap: 10px 12px; }
  .hgo-root.hgo-com-rede .hgo-fato { padding-top: 8px; gap: 4px; }
  .hgo-root.hgo-com-rede .hgo-fato-num { font-size: 24px; }
  .hgo-root.hgo-com-rede .hgo-fato-num small,
  .hgo-root.hgo-com-rede .hgo-fato-num abbr { font-size: 12px; }
  .hgo-root.hgo-com-rede .hgo-fato-rotulo { font-size: 12px; letter-spacing: 0.05em; }
}
/* Até 900px: uma coluna, centrado; a fileira some; o lockup centra. */
@media (max-width: 900px) {
  .hgo-root.hgo-com-rede .hgo-fatos { display: none; }
  .hgo-root.hgo-com-rede .hgo-text { max-width: 560px; gap: 14px; align-items: center; }
  .hgo-root.hgo-com-rede .hgo-rede {
    grid-template-columns: auto auto;
    justify-content: center;
    column-gap: 14px;
    row-gap: 8px;
  }
  .hgo-root.hgo-com-rede .hgo-project-logo { grid-row: 1; }
  .hgo-root.hgo-com-rede .hgo-ge-icon { width: 56px; }
  .hgo-root.hgo-com-rede .hgo-rede-nome { grid-row: 1; align-self: center; font-size: 48px; text-align: left; }
  .hgo-root.hgo-com-rede .hgo-rede-completo {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-self: center;
    font-size: 17px;
    text-align: center;
  }
  .hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 200px; }
  .hgo-root.hgo-com-rede .hgo-tagline { font-size: 15px; }
}
/* Até 600px (celular): cabe nos 844px sem corte. */
@media (max-width: 600px) {
  .hgo-root.hgo-com-rede .hgo-content { gap: 12px; }
  .hgo-root.hgo-com-rede canvas.hgo-canvas { max-width: 300px; max-height: 300px; }
  .hgo-root.hgo-com-rede .hgo-text { gap: 12px; }
  .hgo-root.hgo-com-rede .hgo-ge-icon { width: 48px; }
  .hgo-root.hgo-com-rede .hgo-rede-nome { font-size: 42px; }
  .hgo-root.hgo-com-rede .hgo-rede-completo { font-size: 15px; line-height: 1.35; }
  .hgo-root.hgo-com-rede .hgo-project-title-img { max-width: 170px; }
  .hgo-root.hgo-com-rede .hgo-tagline { font-size: 13.5px; line-height: 1.5; }
}
/* Com o vídeo aberto: de volta ao tamanho de título, como o widget espera. */
.hgo-root.hgo-com-rede.hgo-video-mode .hgo-fatos { display: none; }
.hgo-root.hgo-com-rede.hgo-video-mode .hgo-content {
  grid-template-columns: 1fr 1fr;
  justify-content: normal;
  gap: 32px;
  padding-top: 0;
  max-width: none;
}
.hgo-root.hgo-com-rede.hgo-video-mode canvas.hgo-canvas { max-width: 480px; max-height: 480px; }
.hgo-root.hgo-com-rede.hgo-video-mode .hgo-text { max-width: 100%; gap: 10px; }
.hgo-root.hgo-com-rede.hgo-video-mode .hgo-tagline { font-size: 12px; line-height: 1.5; }
@media (min-width: 901px) {
  .hgo-root.hgo-com-rede.hgo-video-mode .hgo-rede { row-gap: 6px; column-gap: 16px; }
  .hgo-root.hgo-com-rede.hgo-video-mode .hgo-ge-icon { width: 56px; }
  .hgo-root.hgo-com-rede.hgo-video-mode .hgo-rede-nome { font-size: 40px; }
  .hgo-root.hgo-com-rede.hgo-video-mode .hgo-rede-completo { font-size: 16px; }
  .hgo-root.hgo-com-rede.hgo-video-mode .hgo-project-title-img { max-width: 200px; }
}
`;

  // =====================================================================
  // Utilidades: carregar script externo se ausente
  // =====================================================================
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload  = function () { resolve(); };
      s.onerror = function () { reject(new Error('Falha ao carregar ' + src)); };
      document.head.appendChild(s);
    });
  }

  async function ensureDependencies() {
    if (!window.THREE) await loadScript(THREE_CDN);
    // A pagina destino ja usa topojson 3.0.2 — reaproveita se existir
    if (!window.topojson) await loadScript(TOPOJSON_CDN);
  }

  // =====================================================================
  // Template HTML
  // =====================================================================
  /**
   * A barra institucional.
   *
   * `opts.logos` aceita tres formas, e a do meio e' a que importa:
   *
   *   false            sem barra (o padrao, e o certo para quem nao declarou)
   *   true             as cinco, na ordem canonica
   *   ['gov','ufg']    so' as nomeadas, nessa ordem
   *
   * O array existe porque estas logos sao de UMA universidade. Enquanto o
   * unico chamador era a pagina dela, um booleano bastava; num sistema
   * multi-inquilino, cada rede declara as suas — e `true` passou a significar
   * "as cinco da composicao original", nao "as logos do sistema".
   *
   * Nome desconhecido e' ignorado em silencio: a barra e' enfeite
   * institucional, e derrubar a abertura inteira por causa de uma chave
   * errada seria desproporcional.
   */
  const LOGOS_ORDEM = ['gov', 'capes', 'ufg', 'prpg', 'sri'];
  const LOGO_ALT = {
    gov:   'gov.br',
    capes: 'CAPES',
    ufg:   'UFG',
    prpg:  'PRPG — Pró-Reitoria de Pós-Graduação',
    sri:   'SRI — Secretaria de Relações Internacionais'
  };

  function logosBarHTML(opts) {
    if (!opts.logos) return '';
    const quais = Array.isArray(opts.logos)
      ? opts.logos.filter(function (k) { return LOGO_FILES[k] && LOGO_ALT[k]; })
      : LOGOS_ORDEM;
    if (!quais.length) return '';
    return '<div class="hgo-logos-bar">' +
      quais.map(function (k) {
        return '<div class="hgo-logo-slot">' +
          '<img src="' + opts.logosBase + LOGO_FILES[k] + '" alt="' + LOGO_ALT[k] +
          '" class="hgo-logo-img hgo-l-' + k + '"></div>';
      }).join('') +
    '</div>';
  }

  function buildHTML(opts) {
    const lb = opts.logosBase;
    return (
      '<div class="hgo-stars"></div>' +
      (opts.audioEnabled ? (
        '<audio class="hgo-audio" src="' + opts.audioSrc + '" loop preload="auto"></audio>' +
        '<button class="hgo-audio-toggle" aria-label="Ativar/desativar som" title="Som">' +
          '<svg class="hgo-icon-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
            '<line x1="23" y1="9" x2="17" y2="15"/>' +
            '<line x1="17" y1="9" x2="23" y2="15"/>' +
          '</svg>' +
          '<svg class="hgo-icon-unmuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
            '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>' +
            '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>' +
          '</svg>' +
        '</button>' +
        '<div class="hgo-audio-credits" aria-hidden="true">' +
          '<div class="hgo-audio-credits-track">' +
            '<span>Alvorada · Antônio Carlos Gomes · Orquestra Sinfônica Nacional da Universidade Federal Fluminense</span>' +
            '<span>Alvorada · Antônio Carlos Gomes · Orquestra Sinfônica Nacional da Universidade Federal Fluminense</span>' +
          '</div>' +
        '</div>'
      ) : '') +
      (opts.videoEnabled ? (
        '<button class="hgo-video-toggle' + (opts.audioEnabled ? '' : ' hgo-no-audio') + '" aria-label="Assistir vídeo de apresentação" title="Assistir vídeo">' +
          '<svg class="hgo-icon-play" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<circle cx="12" cy="12" r="10"/>' +
            '<polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/>' +
          '</svg>' +
          '<svg class="hgo-icon-stop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<circle cx="12" cy="12" r="10"/>' +
            '<line x1="15" y1="9" x2="9" y2="15"/>' +
            '<line x1="9" y1="9" x2="15" y2="15"/>' +
          '</svg>' +
        '</button>' +
        '<div class="hgo-video-modal" role="dialog" aria-modal="true" aria-label="Vídeo de apresentação">' +
          '<div class="hgo-video-backdrop"></div>' +
          '<div class="hgo-video-dialog">' +
            '<button class="hgo-video-close" aria-label="Fechar vídeo" title="Fechar">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<line x1="18" y1="6" x2="6" y2="18"/>' +
                '<line x1="6" y1="6" x2="18" y2="18"/>' +
              '</svg>' +
            '</button>' +
            '<div class="hgo-video-frame"></div>' +
          '</div>' +
        '</div>'
      ) : '') +
      // A ação mora no alto, à esquerda dos controles do player: é a mesma
      // faixa de comandos da tela, e o canto onde a pessoa já procura botão.
      // O `right` dela sai de `--hgo-acao-right`, calculado no mount conforme
      // quantos controles existem — som e vídeo são opcionais, e um número
      // cravado aqui deixaria buraco ou sobreposição quando um deles sai.
      (opts.acao ? (
        '<button type="button" class="hgo-cta" id="' + opts.acao.id + '">' +
          opts.acao.rotulo +
        '</button>'
      ) : '') +
      logosBarHTML(opts) +
      '<div class="hgo-content">' +
        '<div class="hgo-globe-wrap">' +
          '<canvas class="hgo-canvas"></canvas>' +
          '<div class="hgo-globe-hint">arraste para girar • drag to rotate</div>' +
        '</div>' +
        '<div class="hgo-text">' +
          '<div class="hgo-project-logo">' +
            '<img src="' + lb + LOGO_FILES.capesGlobal + '" alt="" class="hgo-ge-icon">' +
          '</div>' +
          '<h1 class="hgo-project-title">' +
            '<img src="' + lb + LOGO_FILES.capesGlobalName + '" alt="CAPES global.edu" class="hgo-project-title-img">' +
          '</h1>' +
          '<p class="hgo-tagline">Contribuir para o fortalecimento do protagonismo internacional do Brasil e consolidar sua posição como parceiro estratégico em iniciativas globais, além de promover a cooperação mútua, o diálogo intercultural e o desenvolvimento sustentável.</p>' +
          '<p class="hgo-tagline">Levar a pesquisa brasileira ao mundo e trazer o mundo para a pós-graduação do Brasil.</p>' +
        '</div>' +
      '</div>' +
      '<div class="hgo-scroll-hint">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<polyline points="6 9 12 15 18 9"/>' +
        '</svg>' +
      '</div>' +
      '<div class="hgo-signature">' + opts.assinatura + '</div>'
    );
  }

  // =====================================================================
  // Injeta o CSS uma única vez no <head>
  // =====================================================================
  function injectCSS() {
    if (document.getElementById('hgo-styles')) return;
    const st = document.createElement('style');
    st.id = 'hgo-styles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // =====================================================================
  // Inicializa o globo Three.js dentro do container
  // =====================================================================
  function initGlobe(root, opts) {
    const THREE = window.THREE;
    const canvas = root.querySelector('canvas.hgo-canvas');
    const hint   = root.querySelector('.hgo-globe-hint');
    if (!canvas || !THREE) return { destroy: function () {} };

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 3.5;

    const globe = new THREE.Group();
    scene.add(globe);

    function ll3(lat, lng, r) {
      r = r || 1;
      const phi = (90 - lat) * Math.PI / 180;
      const theta = (lng + 180) * Math.PI / 180;
      return new THREE.Vector3(
        -r * Math.sin(phi) * Math.cos(theta),
         r * Math.cos(phi),
         r * Math.sin(phi) * Math.sin(theta)
      );
    }

    const goias = ll3(-16.68, -49.25, 1.012);
    const goiasDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    goiasDot.position.copy(goias); globe.add(goiasDot);

    const goiasGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x7dcfff, transparent: true, opacity: 0.4 })
    );
    goiasGlow.position.copy(goias); globe.add(goiasGlow);

    const pulseRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.035, 0.042, 40),
        new THREE.MeshBasicMaterial({ color: 0x7dcfff, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
      );
      ring.position.copy(goias);
      ring.lookAt(new THREE.Vector3(0, 0, 0));
      ring.userData.offset = i / 3;
      globe.add(ring); pulseRings.push(ring);
    }

    // World
    const worldUrl = opts.worldTopoUrl || '/assets/dados/world-110m.json';
    fetch(worldUrl)
      .then(function (r) {
        if (!r.ok) throw new Error('world-110m.json não encontrado em ' + worldUrl);
        return r.json();
      })
      .then(function (topo) {
        let features = null;
        if (topo.type === 'Topology' && topo.objects && window.topojson) {
          const keys = Object.keys(topo.objects);
          const key = keys.indexOf('countries') >= 0 ? 'countries' : keys[0];
          features = window.topojson.feature(topo, topo.objects[key]).features;
        } else if (topo.type === 'FeatureCollection') {
          features = topo.features;
        } else {
          throw new Error('Formato desconhecido em world-110m.json');
        }
        renderCountryBorders(features);
        renderLandDots(features);
      })
      .catch(function (err) { console.error('[CAPES Hero Globo]', err.message); });

    function renderCountryBorders(features) {
      const worldPos = []; const brPos = [];
      features.forEach(function (f) {
        const g = f.geometry; if (!g) return;
        const props = f.properties || {};
        const name = props.name || props.NAME || props.ADMIN || '';
        const isBrazil = name === 'Brazil' || name === 'Brasil' ||
                         f.id === 'BRA' || f.id === '076' || f.id === 76;
        const target = isBrazil ? brPos : worldPos;
        const radius = isBrazil ? 1.010 : 1.008;
        function processRing(ring) {
          for (let i = 0; i < ring.length - 1; i++) {
            const lng1 = ring[i][0], lat1 = ring[i][1];
            const lng2 = ring[i+1][0], lat2 = ring[i+1][1];
            if (typeof lng1 !== 'number' || typeof lat1 !== 'number') continue;
            const p1 = ll3(lat1, lng1, radius);
            const p2 = ll3(lat2, lng2, radius);
            target.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
          }
        }
        if (g.type === 'Polygon') g.coordinates.forEach(processRing);
        else if (g.type === 'MultiPolygon') g.coordinates.forEach(function (p) { p.forEach(processRing); });
      });
      if (worldPos.length > 0) {
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.Float32BufferAttribute(worldPos, 3));
        globe.add(new THREE.LineSegments(geom, new THREE.LineBasicMaterial({
          color: 0x8dd5ff, transparent: true, opacity: 0.6,
          blending: THREE.AdditiveBlending, depthWrite: false
        })));
      }
      if (brPos.length > 0) {
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.Float32BufferAttribute(brPos, 3));
        globe.add(new THREE.LineSegments(geom, new THREE.LineBasicMaterial({
          color: 0xffffff, transparent: true, opacity: 1,
          blending: THREE.AdditiveBlending, depthWrite: false
        })));
      }
    }

    function renderLandDots(features) {
      const dots = [];
      const STEP = 0.9;
      features.forEach(function (f) {
        const g = f.geometry; if (!g) return;
        let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
        function visit(coords) {
          coords.forEach(function (c) {
            if (typeof c[0] === 'number') {
              if (c[0] < minLng) minLng = c[0];
              if (c[0] > maxLng) maxLng = c[0];
              if (c[1] < minLat) minLat = c[1];
              if (c[1] > maxLat) maxLat = c[1];
            } else visit(c);
          });
        }
        visit(g.coordinates);
        for (let lat = minLat; lat <= maxLat; lat += STEP) {
          for (let lng = minLng; lng <= maxLng; lng += STEP) {
            if (pointInFeature(lng, lat, g)) {
              const p = ll3(lat, lng, 1.002);
              dots.push(p.x, p.y, p.z);
            }
          }
        }
      });
      if (dots.length === 0) return;
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
      globe.add(new THREE.Points(geom, new THREE.PointsMaterial({
        color: 0x9ad8ff, size: 0.014, sizeAttenuation: true,
        transparent: true, opacity: 1, depthWrite: false
      })));
    }

    function pointInFeature(lng, lat, geometry) {
      if (geometry.type === 'Polygon') return pointInPolygon(lng, lat, geometry.coordinates);
      if (geometry.type === 'MultiPolygon') {
        for (let i = 0; i < geometry.coordinates.length; i++) {
          if (pointInPolygon(lng, lat, geometry.coordinates[i])) return true;
        }
      }
      return false;
    }
    function pointInPolygon(lng, lat, polygon) {
      if (!pointInRing(lng, lat, polygon[0])) return false;
      for (let i = 1; i < polygon.length; i++) {
        if (pointInRing(lng, lat, polygon[i])) return false;
      }
      return true;
    }
    function pointInRing(lng, lat, ring) {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1];
        const xj = ring[j][0], yj = ring[j][1];
        const intersect = ((yi > lat) !== (yj > lat)) &&
                          (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    const countries = [
      [36.75,3.04],[-8.84,13.23],[6.50,2.61],[-24.63,25.92],[12.37,-1.52],
      [-3.43,29.93],[14.93,-23.51],[3.85,11.50],[4.36,18.56],[12.13,15.05],
      [-11.70,43.26],[-4.26,15.28],[-4.44,15.27],[11.59,43.15],[30.04,31.24],
      [3.76,8.78],[15.32,38.93],[-26.31,31.14],[9.03,38.74],[0.42,9.47],
      [13.45,-16.58],[5.60,-0.19],[9.51,-13.71],[11.86,-15.58],[6.82,-5.28],
      [-1.29,36.82],[-29.31,27.48],[6.31,-10.80],[32.89,13.19],[-18.88,47.51],
      [-13.97,33.79],[12.64,-8.00],[18.07,-15.97],[-20.16,57.50],[34.02,-6.83],
      [-25.97,32.58],[-22.56,17.08],[13.51,2.11],[9.08,7.49],[-1.95,30.06],
      [0.34,6.73],[14.69,-17.45],[-4.62,55.45],[8.48,-13.23],[2.05,45.32],
      [-25.75,28.19],[4.85,31.58],[15.50,32.56],[-6.17,35.74],[6.17,1.23],
      [36.80,10.18],[0.35,32.58],[-15.42,28.29],[-17.83,31.05],
      [17.12,-61.85],[-34.60,-58.38],[25.08,-77.35],[13.11,-59.62],[17.25,-88.77],
      [-16.49,-68.15],[45.42,-75.70],[-33.45,-70.67],[4.71,-74.07],[9.93,-84.08],
      [23.13,-82.38],[15.30,-61.38],[18.48,-69.92],[-0.18,-78.47],[13.69,-89.22],
      [12.05,-61.75],[14.63,-90.51],[6.80,-58.15],[18.59,-72.33],[14.07,-87.19],
      [17.97,-76.79],[19.43,-99.13],[12.13,-86.25],[8.97,-79.53],[-25.26,-57.58],
      [-12.04,-77.04],[17.30,-62.72],[14.01,-60.99],[13.15,-61.22],[5.87,-55.17],
      [10.66,-61.51],[38.90,-77.04],[-34.90,-56.19],[10.49,-66.88],
      [34.53,69.17],[40.18,44.51],[40.41,49.87],[26.22,50.58],[23.81,90.41],
      [27.47,89.64],[4.90,114.94],[11.56,104.92],[39.90,116.41],[35.17,33.37],
      [-8.56,125.58],[41.72,44.79],[28.61,77.21],[-6.21,106.85],[35.69,51.39],
      [33.31,44.37],[31.77,35.21],[35.68,139.76],[31.95,35.93],[51.17,71.45],
      [29.38,47.99],[42.87,74.59],[17.97,102.60],[33.89,35.50],[3.14,101.69],
      [4.17,73.51],[47.89,106.92],[19.77,96.07],[27.72,85.32],[39.02,125.75],
      [23.59,58.55],[33.69,73.05],[31.90,35.20],[14.60,120.98],[25.29,51.53],
      [55.76,37.62],[24.71,46.68],[1.35,103.82],[37.57,126.98],[6.93,79.86],
      [33.51,36.28],[38.58,68.78],[13.75,100.52],[39.93,32.86],[37.95,58.38],
      [24.45,54.38],[41.31,69.24],[21.03,105.85],[15.35,44.21],
      [41.33,19.82],[42.51,1.52],[48.21,16.37],[53.90,27.56],[50.85,4.35],
      [43.86,18.41],[42.70,23.32],[45.81,15.98],[50.08,14.44],[55.68,12.57],
      [59.44,24.75],[60.17,24.94],[48.86,2.35],[52.52,13.40],[37.98,23.73],
      [47.50,19.04],[64.15,-21.95],[53.35,-6.26],[41.90,12.50],[56.95,24.11],
      [47.14,9.52],[54.69,25.28],[49.61,6.13],[35.90,14.51],[47.01,28.86],
      [43.74,7.42],[42.44,19.26],[52.37,4.90],[41.99,21.43],[59.91,10.75],
      [52.23,21.01],[38.72,-9.14],[44.43,26.10],[43.94,12.45],[44.79,20.45],
      [48.15,17.11],[46.06,14.51],[40.42,-3.70],[59.33,18.07],[46.95,7.45],
      [50.45,30.52],[51.51,-0.13],[41.90,12.45],[42.67,21.17],
      [-35.28,149.13],[-18.14,178.44],[1.33,173.02],[7.12,171.19],[6.92,158.16],
      [-0.55,166.92],[-41.29,174.78],[7.50,134.62],[-9.44,147.18],[-13.83,-171.76],
      [-9.43,159.96],[-21.14,-175.20],[-8.52,179.20],[-17.73,168.32]
    ];

    const ARC_SEGMENTS = 40;
    const arcCurves = [];
    const arcLinePositions = [];

    function bezierPt(a, b, m, t) {
      return new THREE.Vector3(
        (1-t)*(1-t)*a.x + 2*(1-t)*t*m.x + t*t*b.x,
        (1-t)*(1-t)*a.y + 2*(1-t)*t*m.y + t*t*b.y,
        (1-t)*(1-t)*a.z + 2*(1-t)*t*m.z + t*t*b.z
      );
    }

    countries.forEach(function (c) {
      const start = goias.clone();
      const end = ll3(c[0], c[1], 1.012);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      if (mid.length() < 0.05) mid.set(0, 1, 0);
      mid.normalize().multiplyScalar(1 + dist * 0.3);
      const pts = [];
      for (let i = 0; i <= ARC_SEGMENTS; i++) pts.push(bezierPt(start, end, mid, i / ARC_SEGMENTS));
      arcCurves.push(pts);
      for (let i = 0; i < pts.length - 1; i++) {
        arcLinePositions.push(pts[i].x, pts[i].y, pts[i].z);
        arcLinePositions.push(pts[i+1].x, pts[i+1].y, pts[i+1].z);
      }
    });
    const linesGeom = new THREE.BufferGeometry();
    linesGeom.setAttribute('position', new THREE.Float32BufferAttribute(arcLinePositions, 3));
    globe.add(new THREE.LineSegments(linesGeom, new THREE.LineBasicMaterial({
      color: 0x7dcfff, transparent: true, opacity: 0.10,
      blending: THREE.AdditiveBlending, depthWrite: false
    })));

    const countryPositions3D = countries.map(function (c) { return ll3(c[0], c[1], 1.012); });
    const K_NEIGHBORS = 3;
    const meshArcCurves = [];
    const meshLinePositions = [];
    const edgeKeys = new Set();
    for (let i = 0; i < countryPositions3D.length; i++) {
      const a = countryPositions3D[i];
      const distances = [];
      for (let j = 0; j < countryPositions3D.length; j++) {
        if (j === i) continue;
        distances.push({ j: j, d: a.distanceTo(countryPositions3D[j]) });
      }
      distances.sort(function (x, y) { return x.d - y.d; });
      for (let k = 0; k < K_NEIGHBORS && k < distances.length; k++) {
        const j = distances[k].j;
        const key = i < j ? (i + '-' + j) : (j + '-' + i);
        if (edgeKeys.has(key)) continue;
        edgeKeys.add(key);
        const b = countryPositions3D[j];
        const dist = a.distanceTo(b);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        if (mid.length() < 0.05) mid.set(0, 1, 0);
        mid.normalize().multiplyScalar(1 + dist * 0.25);
        const pts = [];
        for (let s = 0; s <= ARC_SEGMENTS; s++) pts.push(bezierPt(a, b, mid, s / ARC_SEGMENTS));
        meshArcCurves.push(pts);
        for (let s = 0; s < pts.length - 1; s++) {
          meshLinePositions.push(pts[s].x, pts[s].y, pts[s].z);
          meshLinePositions.push(pts[s+1].x, pts[s+1].y, pts[s+1].z);
        }
      }
    }
    const meshLinesGeom = new THREE.BufferGeometry();
    meshLinesGeom.setAttribute('position', new THREE.Float32BufferAttribute(meshLinePositions, 3));
    globe.add(new THREE.LineSegments(meshLinesGeom, new THREE.LineBasicMaterial({
      color: 0x7dcfff, transparent: true, opacity: 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false
    })));

    const meshParticleCount = Math.min(meshArcCurves.length, 180);
    const meshParticlePositions = new Float32Array(meshParticleCount * 3);
    const meshParticleState = [];
    for (let i = 0; i < meshParticleCount; i++) {
      meshParticleState.push({
        arcIdx: Math.floor(Math.random() * meshArcCurves.length),
        t: Math.random(), dir: Math.random() > 0.5 ? 1 : -1,
        speed: 0.003 + Math.random() * 0.004
      });
    }
    const meshPGeom = new THREE.BufferGeometry();
    meshPGeom.setAttribute('position', new THREE.BufferAttribute(meshParticlePositions, 3));
    globe.add(new THREE.Points(meshPGeom, new THREE.PointsMaterial({
      color: 0x9ad8ff, size: 0.018, sizeAttenuation: true,
      transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
    })));

    const dotPositions = new Float32Array(countries.length * 3);
    countries.forEach(function (c, i) {
      const p = ll3(c[0], c[1], 1.012);
      dotPositions[i*3] = p.x; dotPositions[i*3+1] = p.y; dotPositions[i*3+2] = p.z;
    });
    const dotsGeom = new THREE.BufferGeometry();
    dotsGeom.setAttribute('position', new THREE.BufferAttribute(dotPositions, 3));
    globe.add(new THREE.Points(dotsGeom, new THREE.PointsMaterial({
      color: 0x7dcfff, size: 0.016, sizeAttenuation: true,
      transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
    })));

    const particlesPerArc = 2;
    const particlePositions = new Float32Array(countries.length * particlesPerArc * 3);
    const particleState = [];
    for (let i = 0; i < countries.length; i++) {
      for (let j = 0; j < particlesPerArc; j++) {
        particleState.push({
          arcIdx: i, t: Math.random(), dir: j === 0 ? 1 : -1,
          speed: 0.004 + Math.random() * 0.004
        });
      }
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    globe.add(new THREE.Points(pGeom, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.028, sizeAttenuation: true,
      transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false
    })));

    // Redes nacionais
    const networks = [
      { name: 'GAIA', color: 0x2eaa62, travelColor: 0xb9e6ca, unis: [
        { lat: -7.234,  lng: -39.411 }, { lat: -16.679, lng: -49.253 },
        { lat: -23.550, lng: -46.633 }, { lat: -22.744, lng: -43.706 },
        { lat: -23.620, lng: -46.680 }, { lat: -29.716, lng: -52.425 }
      ]},
      { name: 'RIUDS', color: 0xe0b434, travelColor: 0xf0db94, unis: [
        { lat: -5.369,  lng: -49.117 }, { lat: -7.116,  lng: -34.861 },
        { lat: -16.679, lng: -49.253 }, { lat: -23.620, lng: -46.680 },
        { lat: -23.200, lng: -45.886 }, { lat: -31.330, lng: -54.107 }
      ]},
      { name: 'UNICLIMA', color: 0xb83c3c, travelColor: 0xe5a8a8, unis: [
        { lat:  2.820,  lng: -60.672 }, { lat: -12.670, lng: -39.102 },
        { lat: -16.679, lng: -49.253 }, { lat: -22.744, lng: -43.706 },
        { lat: -27.100, lng: -52.615 }, { lat: -15.933, lng: -50.140 }
      ]}
    ];
    const travStates = [];
    networks.forEach(function (net) {
      net.unis.forEach(function (u) { u.pos = ll3(u.lat, u.lng, 1.014); });
      const meshLinePos = [];
      for (let i = 0; i < net.unis.length; i++) {
        for (let j = i + 1; j < net.unis.length; j++) {
          const a = net.unis[i].pos, b = net.unis[j].pos;
          const d = a.distanceTo(b);
          const m = a.clone().add(b).multiplyScalar(0.5);
          if (m.length() < 0.05) m.set(0, 1, 0);
          m.normalize().multiplyScalar(1 + d * 0.4);
          for (let k = 0; k < 24; k++) {
            const p1 = bezierPt(a, b, m, k / 24);
            const p2 = bezierPt(a, b, m, (k+1) / 24);
            meshLinePos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
          }
        }
      }
      const mGeom = new THREE.BufferGeometry();
      mGeom.setAttribute('position', new THREE.Float32BufferAttribute(meshLinePos, 3));
      globe.add(new THREE.LineSegments(mGeom, new THREE.LineBasicMaterial({
        color: net.color, transparent: true, opacity: 0.45,
        blending: THREE.AdditiveBlending, depthWrite: false
      })));
      net.unis.forEach(function (u) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.010, 12, 12), new THREE.MeshBasicMaterial({ color: net.color }));
        d.position.copy(u.pos); globe.add(d);
        const g = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 12), new THREE.MeshBasicMaterial({ color: net.color, transparent: true, opacity: 0.4 }));
        g.position.copy(u.pos); globe.add(g);
      });
      const pathCurves = [];
      for (let i = 0; i < net.unis.length; i++) {
        const a = net.unis[i].pos;
        const b = net.unis[(i+1) % net.unis.length].pos;
        const d = a.distanceTo(b);
        const m = a.clone().add(b).multiplyScalar(0.5);
        if (m.length() < 0.05) m.set(0, 1, 0);
        m.normalize().multiplyScalar(1 + d * 0.4);
        const pts = [];
        for (let k = 0; k <= 60; k++) pts.push(bezierPt(a, b, m, k / 60));
        pathCurves.push(pts);
      }
      const travDot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 16), new THREE.MeshBasicMaterial({ color: net.travelColor }));
      const travGlow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), new THREE.MeshBasicMaterial({ color: net.color, transparent: true, opacity: 0.55 }));
      globe.add(travDot); globe.add(travGlow);
      travDot.position.copy(net.unis[0].pos);
      travGlow.position.copy(net.unis[0].pos);
      travStates.push({ edgeIdx: 0, t: Math.random(), speed: 0.028, pathCurves: pathCurves, travDot: travDot, travGlow: travGlow });
    });

    // Interação
    let isDragging = false, prevX = 0, prevY = 0, velX = 0, velY = 0;
    let autoRotate = true, autoTimer = null, userInteracted = false;

    function onDown(e) {
      isDragging = true;
      const t = e.touches ? e.touches[0] : e;
      prevX = t.clientX; prevY = t.clientY;
      autoRotate = false;
      clearTimeout(autoTimer);
      if (!userInteracted) { userInteracted = true; if (hint) hint.classList.add('hgo-hide'); }
    }
    function onMove(e) {
      if (!isDragging) return;
      if (e.preventDefault && e.cancelable) e.preventDefault();
      const t = e.touches ? e.touches[0] : e;
      const dx = t.clientX - prevX, dy = t.clientY - prevY;
      globe.rotation.y += dx * 0.006;
      globe.rotation.x += dy * 0.006;
      globe.rotation.x = Math.max(-1.2, Math.min(1.2, globe.rotation.x));
      velX = dx * 0.006; velY = dy * 0.006;
      prevX = t.clientX; prevY = t.clientY;
    }
    function onUp() {
      if (!isDragging) return;
      isDragging = false;
      autoTimer = setTimeout(function () { autoRotate = true; }, 2500);
    }

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    const hintTimer = setTimeout(function () {
      if (!userInteracted && hint) hint.classList.add('hgo-hide');
    }, 6000);

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const aspect = rect.width / rect.height;
      camera.aspect = aspect;
      camera.position.z = aspect < 1 ? 3.5 / aspect : 3.5;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    }
    window.addEventListener('resize', resize);
    setTimeout(resize, 50);
    setTimeout(resize, 300);

    const gHyp = Math.sqrt(goias.x * goias.x + goias.z * goias.z);
    globe.rotation.y = -Math.atan2(goias.x, goias.z);
    globe.rotation.x = Math.atan2(goias.y, gHyp);

    // ---------------------------------------------------------------------
    // Tour cinematográfico de câmera — paradas e interpolação suave
    // ---------------------------------------------------------------------
    function rotForLatLng(lat, lng) {
      const p = ll3(lat, lng, 1);
      const hyp = Math.sqrt(p.x * p.x + p.z * p.z);
      return { rx: Math.atan2(p.y, hyp), ry: -Math.atan2(p.x, p.z) };
    }
    const tourTargets = [
      rotForLatLng(-16.68, -49.25),  // Brasil (Goiás)
      rotForLatLng(  40,   -100),    // América do Norte
      rotForLatLng(  35,    100),    // Ásia
      rotForLatLng(  18,     20)     // África com pedacinho de Europa
    ];
    const TOUR_LEG_DURATION = 8.0; // segundos por trecho
    let tourIdx = 0;
    let tourT   = 0;
    function lerpAngle(a, b, t) {
      const diff = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      return a + diff * t;
    }
    function easeInOutQuad(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    let tt = 0;
    const posAttr = pGeom.attributes.position;
    let rafId = null;
    let destroyed = false;

    function animate() {
      if (destroyed) return;
      rafId = requestAnimationFrame(animate);
      tt += 0.016;

      if (!isDragging) {
        if (Math.abs(velX) > 0.0002 || Math.abs(velY) > 0.0002) {
          globe.rotation.y += velX; globe.rotation.x += velY;
          globe.rotation.x = Math.max(-1.2, Math.min(1.2, globe.rotation.x));
          velX *= 0.95; velY *= 0.95;
        } else if (autoRotate) {
          // Avança o tour a velocidade fixa (constante)
          tourT += 0.016 / TOUR_LEG_DURATION;
          if (tourT >= 1) {
            tourT = 0;
            tourIdx = (tourIdx + 1) % tourTargets.length;
          }
          const eased = easeInOutQuad(tourT);
          const cur  = tourTargets[tourIdx];
          const next = tourTargets[(tourIdx + 1) % tourTargets.length];
          globe.rotation.x = lerpAngle(cur.rx, next.rx, eased);
          globe.rotation.y = lerpAngle(cur.ry, next.ry, eased);
        }
      }

      for (let i = 0; i < particleState.length; i++) {
        const ps = particleState[i];
        ps.t += ps.dir * ps.speed;
        if (ps.t >= 1) { ps.t = 1; ps.dir = -1; }
        else if (ps.t <= 0) { ps.t = 0; ps.dir = 1; }
        const curve = arcCurves[ps.arcIdx];
        const idx = Math.min(Math.floor(ps.t * (curve.length - 1)), curve.length - 1);
        const pt = curve[idx];
        particlePositions[i*3] = pt.x; particlePositions[i*3+1] = pt.y; particlePositions[i*3+2] = pt.z;
      }
      posAttr.needsUpdate = true;

      for (let i = 0; i < meshParticleState.length; i++) {
        const ps = meshParticleState[i];
        ps.t += ps.dir * ps.speed;
        if (ps.t >= 1 || ps.t <= 0) {
          ps.arcIdx = Math.floor(Math.random() * meshArcCurves.length);
          ps.dir = Math.random() > 0.5 ? 1 : -1;
          ps.t = ps.dir > 0 ? 0 : 1;
        }
        const curve = meshArcCurves[ps.arcIdx];
        const idx = Math.min(Math.floor(ps.t * (curve.length - 1)), curve.length - 1);
        const pt = curve[idx];
        meshParticlePositions[i*3] = pt.x; meshParticlePositions[i*3+1] = pt.y; meshParticlePositions[i*3+2] = pt.z;
      }
      meshPGeom.attributes.position.needsUpdate = true;

      const s = 1 + Math.sin(tt * 4) * 0.2;
      for (let n = 0; n < travStates.length; n++) {
        const ts = travStates[n];
        ts.t += ts.speed;
        if (ts.t >= 1) { ts.t = 0; ts.edgeIdx = (ts.edgeIdx + 1) % ts.pathCurves.length; }
        const tcurve = ts.pathCurves[ts.edgeIdx];
        const tidx = Math.min(Math.floor(ts.t * (tcurve.length - 1)), tcurve.length - 1);
        const tpt = tcurve[tidx];
        ts.travDot.position.copy(tpt); ts.travGlow.position.copy(tpt);
        ts.travGlow.scale.set(s, s, s);
      }
      for (let i = 0; i < pulseRings.length; i++) {
        const r = pulseRings[i];
        const phase = (tt * 0.4 + r.userData.offset) % 1;
        const sc = 1 + phase * 6;
        r.scale.set(sc, sc, 1);
        r.material.opacity = 0.75 * (1 - phase);
      }
      const gp = 1 + Math.sin(tt * 2) * 0.15;
      goiasGlow.scale.set(gp, gp, gp);

      renderer.render(scene, camera);
    }

    resize();
    animate();

    return {
      destroy: function () {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        clearTimeout(autoTimer); clearTimeout(hintTimer);
        canvas.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        canvas.removeEventListener('touchstart', onDown);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onUp);
        window.removeEventListener('resize', resize);
        renderer.dispose();
      }
    };
  }

  // =====================================================================
  // Áudio (play/pause via botão)
  // =====================================================================
  function initAudio(root, opts) {
    const audio = root.querySelector('audio.hgo-audio');
    const btn   = root.querySelector('.hgo-audio-toggle');
    if (!audio || !btn) return { destroy: function () {} };

    audio.volume = opts.audioVolume;

    function onClick() {
      if (audio.paused) {
        audio.play().then(function () { btn.classList.add('hgo-playing'); })
                    .catch(function () { /* bloqueado pelo navegador */ });
      } else {
        audio.pause();
        btn.classList.remove('hgo-playing');
      }
    }
    function onPause() { btn.classList.remove('hgo-playing'); }
    function onPlay()  { btn.classList.add('hgo-playing'); }

    btn.addEventListener('click', onClick);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play',  onPlay);

    return {
      destroy: function () {
        try { audio.pause(); } catch (_) {}
        btn.removeEventListener('click', onClick);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('play', onPlay);
      }
    };
  }

  // =====================================================================
  // Botão de vídeo + modal com iframe do YouTube
  // =====================================================================
  function initVideo(root, opts) {
    const btn   = root.querySelector('.hgo-video-toggle');
    const modal = root.querySelector('.hgo-video-modal');
    if (!btn || !modal) return { destroy: function () {} };

    const frame    = modal.querySelector('.hgo-video-frame');
    const closeBtn = modal.querySelector('.hgo-video-close');
    const backdrop = modal.querySelector('.hgo-video-backdrop');
    const audio    = root.querySelector('audio.hgo-audio');
    let audioWasPlaying = false;
    let closeTimer = null;

    function open() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      // (re)cria iframe a cada abertura — garante reinício limpo do vídeo
      frame.innerHTML = '';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/' + encodeURIComponent(opts.videoId) + '?autoplay=1&rel=0&modestbranding=1';
      iframe.title = 'Vídeo de apresentação';
      iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      iframe.setAttribute('allowfullscreen', '');
      frame.appendChild(iframe);

      modal.classList.add('hgo-video-open');
      root.classList.add('hgo-video-mode');
      btn.classList.add('hgo-video-playing');
      btn.setAttribute('aria-label', 'Fechar vídeo');
      btn.setAttribute('title', 'Fechar vídeo');
      if (audio && !audio.paused) { audioWasPlaying = true; audio.pause(); }
      document.addEventListener('keydown', onKey);
    }

    function close() {
      modal.classList.remove('hgo-video-open');
      root.classList.remove('hgo-video-mode');
      btn.classList.remove('hgo-video-playing');
      btn.setAttribute('aria-label', 'Assistir vídeo de apresentação');
      btn.setAttribute('title', 'Assistir vídeo');
      // remove o iframe DEPOIS da transição, para não cortar visualmente
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        if (!modal.classList.contains('hgo-video-open')) frame.innerHTML = '';
        closeTimer = null;
      }, 700);
      if (audioWasPlaying && audio) {
        audio.play().catch(function () {});
        audioWasPlaying = false;
      }
      document.removeEventListener('keydown', onKey);
    }

    function isOpen() { return modal.classList.contains('hgo-video-open'); }
    function toggle() { if (isOpen()) close(); else open(); }
    function onKey(e) { if (e.key === 'Escape' && isOpen()) close(); }

    btn.addEventListener('click', toggle);
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);

    return {
      destroy: function () {
        close();
        btn.removeEventListener('click', toggle);
        closeBtn.removeEventListener('click', close);
        backdrop.removeEventListener('click', close);
      }
    };
  }

  // =====================================================================
  // Oculta a navbar do destino enquanto o hero estiver em vista
  // =====================================================================
  function initNavbarSwap(root, opts) {
    if (!opts.hideNavbarSelector) return { destroy: function () {} };
    const navbar = document.querySelector(opts.hideNavbarSelector);
    if (!navbar) return { destroy: function () {} };

    const logosBar = root.querySelector('.hgo-logos-bar');
    const audioBtn = root.querySelector('.hgo-audio-toggle');
    const videoBtn = root.querySelector('.hgo-video-toggle');
    const acaoBtn  = root.querySelector('.hgo-cta');

    navbar.classList.add('hgo-navbar-ready', 'hgo-navbar-hidden');

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Enquanto > 45% do hero estiver visível:
        //   - navbar do destino: oculta
        //   - logos-bar + botão de áudio + botão de vídeo: visíveis
        // Quando o hero ficar <= 45% visível: inverte (crossfade).
        const heroVisible = entry.isIntersecting && entry.intersectionRatio > 0.45;
        if (heroVisible) {
          navbar.classList.add('hgo-navbar-hidden');
          if (logosBar) logosBar.classList.remove('hgo-logos-hidden');
          if (audioBtn) audioBtn.classList.remove('hgo-audio-hidden');
          if (videoBtn) videoBtn.classList.remove('hgo-audio-hidden');
          if (acaoBtn)  acaoBtn.classList.remove('hgo-audio-hidden');
        } else {
          navbar.classList.remove('hgo-navbar-hidden');
          if (logosBar) logosBar.classList.add('hgo-logos-hidden');
          if (audioBtn) audioBtn.classList.add('hgo-audio-hidden');
          if (videoBtn) videoBtn.classList.add('hgo-audio-hidden');
          if (acaoBtn)  acaoBtn.classList.add('hgo-audio-hidden');
        }
      });
    }, { threshold: [0, 0.45, 0.5, 1] });

    observer.observe(root);

    return {
      destroy: function () {
        observer.disconnect();
        navbar.classList.remove('hgo-navbar-hidden', 'hgo-navbar-ready');
        if (logosBar) logosBar.classList.remove('hgo-logos-hidden');
        if (audioBtn) audioBtn.classList.remove('hgo-audio-hidden');
        if (videoBtn) videoBtn.classList.remove('hgo-audio-hidden');
        if (acaoBtn)  acaoBtn.classList.remove('hgo-audio-hidden');
      }
    };
  }

  // =====================================================================
  // API PÚBLICA: mount
  // =====================================================================
  function mount(container, userOpts) {
    if (!container) { console.error('[CapesHeroGlobo] container inválido'); return null; }
    const opts = Object.assign({}, DEFAULTS, userOpts || {});

    injectCSS();

    // Torna o próprio container o .hgo-root (em vez de wrapper adicional)
    container.classList.add('hgo-root');
    if (!opts.logos) container.classList.add('hgo-sem-logos');

    // Onde a ação para, à esquerda dos controles: um passo por controle que
    // exista. São 52px no desktop (botão de 40 + 12 de folga) e 40px no
    // telefone (32 + 8), as mesmas medidas com que som e vídeo se afastam um
    // do outro. Com os dois desligados, a ação encosta na margem.
    if (opts.acao) {
      const controles = (opts.audioEnabled ? 1 : 0) + (opts.videoEnabled ? 1 : 0);
      container.style.setProperty('--hgo-acao-right', (20 + 52 * controles) + 'px');
      container.style.setProperty('--hgo-acao-right-mob', (16 + 40 * controles) + 'px');
    }
    container.innerHTML = buildHTML(opts);

    let globeApi  = { destroy: function () {} };
    let audioApi  = { destroy: function () {} };
    let videoApi  = { destroy: function () {} };
    let navApi    = { destroy: function () {} };

    ensureDependencies()
      .then(function () {
        globeApi = initGlobe(container, opts);
        audioApi = initAudio(container, opts);
        videoApi = initVideo(container, opts);
        navApi   = initNavbarSwap(container, opts);
      })
      .catch(function (err) { console.error('[CapesHeroGlobo]', err); });

    return {
      destroy: function () {
        globeApi.destroy(); audioApi.destroy(); videoApi.destroy(); navApi.destroy();
        container.classList.remove('hgo-root', 'hgo-sem-logos');
        container.innerHTML = '';
      }
    };
  }
  /**
   * As logos entram DEPOIS do mount, pela porta aberta aqui.
   *
   * A abertura pública de uma rede monta o hero na hora, para quem chega ver o
   * globo e não uma tela preta esperando o Firebase, e só depois sabe quais
   * logos a rede declarou (`publico/resumo.hero_logos`). Remontar o hero por
   * causa de cinco imagens seria carregar o Three.js duas vezes. Então a barra
   * é posta (ou trocada) no hero já montado, com a mesma marcação do mount.
   *
   * Devolve a barra, para quem chamou decidir quando escondê-la: nesta página
   * não há barra superior para o observador do mount vigiar.
   */
  function logos(containerEl, lista) {
    // O mount faz do próprio container o .hgo-root (sem wrapper).
    const root = containerEl && containerEl.classList && containerEl.classList.contains('hgo-root')
      ? containerEl : null;
    if (!root) return null;
    root.classList.remove('hgo-sem-logos');
    const antiga = root.querySelector('.hgo-logos-bar');
    if (antiga) antiga.remove();
    const html = logosBarHTML({ logos: lista, logosBase: DEFAULTS.logosBase });
    if (!html) return null;
    // No mesmo lugar em que o mount a põe: logo antes do conteúdo.
    const conteudo = root.querySelector('.hgo-content');
    if (conteudo) conteudo.insertAdjacentHTML('beforebegin', html);
    else root.insertAdjacentHTML('afterbegin', html);
    return root.querySelector('.hgo-logos-bar');
  }


  /**
   * O nome da rede entra DEPOIS do mount, pela mesma porta das logos.
   *
   * A porta de entrada de uma rede é a página DELA, mas o hero nasce com a
   * marca do programa (CAPES Global), porque sobe antes de o Firebase dizer
   * que rede é. Quando o doc da rede chega, o nome vai acima da marca, como
   * título da página, e a marca encolhe (classe hgo-com-rede). `dados` é
   * { nome, nome_completo }: o nome vira o h1 ("Rede GAIA"); a marca deixa
   * de ser h1 (vira <p>, com a mesma imagem e o mesmo alt); o nome por
   * extenso, se houver, fica numa linha abaixo do nome. Chamar de novo
   * troca o bloco; sem nome, não faz nada. Devolve o bloco.
   */
  /* O widget só remede o globo no resize da janela, e rede() e fatos()
     mudam a grade depois do mount: três avisos cobrem a transição de 0,6s
     que o CSS põe no teto do canvas. */
  function avisarRedimensionamento() {
    [0, 350, 700].forEach(function (ms) {
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, ms);
    });
  }

  function rede(containerEl, dados) {
    const root = containerEl && containerEl.classList && containerEl.classList.contains('hgo-root')
      ? containerEl : null;
    if (!root || !dados || !dados.nome) return null;
    const texto = root.querySelector('.hgo-text');
    const marca = root.querySelector('.hgo-project-title');
    if (!texto || !marca) return null;
    const antigo = root.querySelector('.hgo-rede');
    if (antigo) {
      // A folha mora dentro do bloco (o lockup, abaixo): sai antes de o
      // bloco ir embora, ou a segunda chamada a perderia.
      const folhaAntiga = antigo.querySelector('.hgo-project-logo');
      if (folhaAntiga) texto.insertBefore(folhaAntiga, antigo);
      antigo.remove();
    }

    const bloco = document.createElement('div');
    bloco.className = 'hgo-rede';
    const nome = document.createElement('h1');
    nome.className = 'hgo-rede-nome';
    nome.textContent = dados.nome;
    bloco.appendChild(nome);
    if (dados.nome_completo) {
      const completo = document.createElement('p');
      completo.className = 'hgo-rede-completo';
      completo.textContent = dados.nome_completo;
      bloco.appendChild(completo);
    }

    // A marca deixa de ser o h1 da página: o nome da rede é.
    let alvo = marca;
    if (marca.tagName === 'H1') {
      alvo = document.createElement('p');
      alvo.className = marca.className;
      while (marca.firstChild) alvo.appendChild(marca.firstChild);
      marca.replaceWith(alvo);
    }
    texto.insertBefore(bloco, alvo);
    // O lockup: a folha (o ícone do programa, que encabeçava a coluna e lia
    // antes do nome da rede) vai para o lado do nome, dentro do bloco; o
    // CSS de .hgo-com-rede monta a grade.
    const folha = root.querySelector('.hgo-project-logo');
    if (folha && folha.parentNode !== bloco) bloco.insertBefore(folha, nome);
    root.classList.add('hgo-com-rede');
    avisarRedimensionamento();
    return bloco;
  }

  /**
   * A Rede em números: uma fileira de fatos no fim do bloco de texto, pela
   * mesma porta das logos e do nome. `dados` = { titulo, itens }: o título
   * é a cabeça da fileira ("A Rede em números · 2026 a 2030") e o nome
   * acessível do grupo; cada item é { pre, num, pos, posTitulo, rotulo },
   * um número grande com afixos menores (R$, mi) e o rótulo. Quem monta os
   * itens é quem tem os dados (abertura.js, do resumo público); o widget
   * só desenha. Chamar de novo troca a fileira; sem itens, tira-a. A
   * fileira some abaixo de 900px e com o vídeo aberto (CSS). Devolve o
   * bloco.
   */
  function fatos(containerEl, dados) {
    const root = containerEl && containerEl.classList && containerEl.classList.contains('hgo-root')
      ? containerEl : null;
    if (!root) return null;
    const texto = root.querySelector('.hgo-text');
    if (!texto) return null;
    const antigo = texto.querySelector('.hgo-fatos');
    if (antigo) antigo.remove();
    const itens = dados && Array.isArray(dados.itens)
      ? dados.itens.filter(function (f) { return f && f.num; }) : [];
    if (!itens.length) return null;

    const bloco = document.createElement('div');
    bloco.className = 'hgo-fatos';
    bloco.setAttribute('role', 'group');
    const cabeca = document.createElement('p');
    cabeca.className = 'hgo-fatos-cabeca';
    cabeca.id = 'hgo-fatos-cabeca';
    cabeca.textContent = dados.titulo || 'A Rede em números';
    bloco.setAttribute('aria-labelledby', cabeca.id);
    bloco.appendChild(cabeca);
    const lista = document.createElement('ul');
    lista.className = 'hgo-fatos-lista';
    lista.setAttribute('role', 'list');
    itens.forEach(function (f) {
      const item = document.createElement('li');
      item.className = 'hgo-fato';
      const num = document.createElement('span');
      num.className = 'hgo-fato-num';
      if (f.pre) {
        const pre = document.createElement('small');
        pre.textContent = f.pre;
        num.appendChild(pre);
        num.appendChild(document.createTextNode(' '));
      }
      num.appendChild(document.createTextNode(String(f.num)));
      if (f.pos) {
        const pos = document.createElement('abbr');
        pos.textContent = f.pos;
        if (f.posTitulo) pos.title = f.posTitulo;
        num.appendChild(document.createTextNode(' '));
        num.appendChild(pos);
      }
      const rotulo = document.createElement('span');
      rotulo.className = 'hgo-fato-rotulo';
      rotulo.textContent = f.rotulo || '';
      item.appendChild(num);
      item.appendChild(rotulo);
      lista.appendChild(item);
    });
    bloco.appendChild(lista);
    texto.appendChild(bloco);
    avisarRedimensionamento();
    return bloco;
  }

  window.CapesHeroGlobo = {mount: mount, logos, rede, fatos };
})();
