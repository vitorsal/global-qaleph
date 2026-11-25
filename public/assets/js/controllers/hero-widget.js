
(function () {
  'use strict';

  const tr = (s, p) => (window.CGT_T ? window.CGT_T(s, p) : s);

  if (window.CapesHeroGlobo) return;

  const DEFAULTS = {
    worldTopoUrl: '/assets/dados/world-110m.json',
    dataBase: '/assets/hero-globo/data/',
    logosBase: '/assets/img/',
    hideNavbarSelector: '.top-navbar',
    audioVolume: 0.35,
    audioEnabled: true,
    audioSrc: '/assets/hero-globo/data/audio/alvorada.mp3',
    videoEnabled: true,
    videoId: 'Yrg6n7b0ow0',

    logos: false,
    assinatura: 'Qaleph Tecnologia &middot; '
      + '<a href="mailto:global@qaleph.com" class="link-inherit">global@qaleph.com</a>',
    acao: null
  };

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

    if (!window.topojson) await loadScript(TOPOJSON_CDN);
  }

  const LOGOS_ORDEM = ['gov', 'capes', 'ufg', 'prpg', 'sri'];
  function logoAlt(k) {
    switch (k) {
      case 'gov':   return 'gov.br';
      case 'capes': return 'CAPES';
      case 'ufg':   return 'UFG';
      case 'prpg':  return tr('PRPG — Pró-Reitoria de Pós-Graduação');
      case 'sri':   return tr('SRI — Secretaria de Relações Internacionais');
      default:      return '';
    }
  }

  function logosBarHTML(opts) {
    if (!opts.logos) return '';
    const quais = Array.isArray(opts.logos)
      ? opts.logos.filter(function (k) { return LOGO_FILES[k] && logoAlt(k); })
      : LOGOS_ORDEM;
    if (!quais.length) return '';
    return '<div class="hgo-logos-bar">' +
      quais.map(function (k) {
        return '<div class="hgo-logo-slot">' +
          '<img src="' + opts.logosBase + LOGO_FILES[k] + '" alt="' + logoAlt(k) +
          '" class="hgo-logo-img hgo-l-' + k + '"></div>';
      }).join('') +
    '</div>';
  }

  function buildHTML(opts) {
    const lb = opts.logosBase;
    return (
      '<div class="hgo-stars"></div>' +
      (opts.audioEnabled ? (
        '<audio class="hgo-audio" src="' + opts.audioSrc + '" loop preload="none"></audio>' +
        '<button class="hgo-audio-toggle" aria-label="' + tr('Ativar/desativar som') + '" title="' + tr('Som') + '">' +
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
        '<button class="hgo-video-toggle' + (opts.audioEnabled ? '' : ' hgo-no-audio') + '" aria-label="' + tr('Assistir vídeo de apresentação') + '" title="' + tr('Assistir vídeo') + '">' +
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
        '<div class="hgo-video-modal" role="dialog" aria-modal="true" aria-label="' + tr('Vídeo de apresentação') + '">' +
          '<div class="hgo-video-backdrop"></div>' +
          '<div class="hgo-video-dialog">' +
            '<button class="hgo-video-close" aria-label="' + tr('Fechar vídeo') + '" title="' + tr('Fechar') + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<line x1="18" y1="6" x2="6" y2="18"/>' +
                '<line x1="6" y1="6" x2="18" y2="18"/>' +
              '</svg>' +
            '</button>' +
            '<div class="hgo-video-frame"></div>' +
          '</div>' +
        '</div>'
      ) : '') +

      (opts.acao ? (
        '<button type="button" class="hgo-cta" id="' + opts.acao.id + '">' +
          opts.acao.rotulo +
        '</button>'
      ) : '') +
      logosBarHTML(opts) +
      '<div class="hgo-content">' +
        '<div class="hgo-globe-wrap">' +
          '<canvas class="hgo-canvas"></canvas>' +
          '<div class="hgo-globe-hint">' + tr('arraste para girar • drag to rotate') + '</div>' +
        '</div>' +
        '<div class="hgo-text">' +
          '<div class="hgo-project-logo">' +
            '<img src="' + lb + LOGO_FILES.capesGlobal + '" alt="" width="78" height="72" class="hgo-ge-icon">' +
          '</div>' +
          '<h1 class="hgo-project-title">' +
            '<img src="' + lb + LOGO_FILES.capesGlobalName + '" alt="CAPES global.edu" width="280" height="39" class="hgo-project-title-img">' +
          '</h1>' +
          '<p class="hgo-tagline">' + tr('Contribuir para o fortalecimento do protagonismo internacional do Brasil e consolidar sua posição como parceiro estratégico em iniciativas globais, além de promover a cooperação mútua, o diálogo intercultural e o desenvolvimento sustentável.') + '</p>' +
          '<p class="hgo-tagline">' + tr('Levar a pesquisa brasileira ao mundo e trazer o mundo para a pós-graduação do Brasil.') + '</p>' +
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

    function rotForLatLng(lat, lng) {
      const p = ll3(lat, lng, 1);
      const hyp = Math.sqrt(p.x * p.x + p.z * p.z);
      return { rx: Math.atan2(p.y, hyp), ry: -Math.atan2(p.x, p.z) };
    }
    const tourTargets = [
      rotForLatLng(-16.68, -49.25),
      rotForLatLng(  40,   -100),
      rotForLatLng(  35,    100),
      rotForLatLng(  18,     20)
    ];
    const TOUR_LEG_DURATION = 8.0;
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
    let emTela = true;

    function animate() {
      if (destroyed || !emTela) { rafId = null; return; }
      rafId = requestAnimationFrame(animate);
      tt += 0.016;

      if (!isDragging) {
        if (Math.abs(velX) > 0.0002 || Math.abs(velY) > 0.0002) {
          globe.rotation.y += velX; globe.rotation.x += velY;
          globe.rotation.x = Math.max(-1.2, Math.min(1.2, globe.rotation.x));
          velX *= 0.95; velY *= 0.95;
        } else if (autoRotate) {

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

    let visObs = null;
    if ('IntersectionObserver' in window) {
      visObs = new IntersectionObserver(function (entries) {
        emTela = !!(entries[0] && entries[0].isIntersecting);
        if (emTela && !rafId && !destroyed) animate();
      }, { threshold: 0.05 });
      visObs.observe(root);
    }

    return {
      destroy: function () {
        destroyed = true;
        if (visObs) visObs.disconnect();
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

  function initAudio(root, opts) {
    const audio = root.querySelector('audio.hgo-audio');
    const btn   = root.querySelector('.hgo-audio-toggle');
    if (!audio || !btn) return { destroy: function () {} };

    audio.volume = opts.audioVolume;

    function onClick() {
      if (audio.paused) {
        audio.play().then(function () { btn.classList.add('hgo-playing'); })
                    .catch(function () {  });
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

      frame.innerHTML = '';
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/' + encodeURIComponent(opts.videoId) + '?autoplay=1&rel=0&modestbranding=1';
      iframe.title = tr('Vídeo de apresentação');
      iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      iframe.setAttribute('allowfullscreen', '');
      frame.appendChild(iframe);

      modal.classList.add('hgo-video-open');
      root.classList.add('hgo-video-mode');
      btn.classList.add('hgo-video-playing');
      btn.setAttribute('aria-label', tr('Fechar vídeo'));
      btn.setAttribute('title', tr('Fechar vídeo'));
      if (audio && !audio.paused) { audioWasPlaying = true; audio.pause(); }
      document.addEventListener('keydown', onKey);
    }

    function close() {
      modal.classList.remove('hgo-video-open');
      root.classList.remove('hgo-video-mode');
      btn.classList.remove('hgo-video-playing');
      btn.setAttribute('aria-label', tr('Assistir vídeo de apresentação'));
      btn.setAttribute('title', tr('Assistir vídeo'));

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

  function mount(container, userOpts) {
    if (!container) { console.error('[CapesHeroGlobo] container inválido'); return null; }
    const opts = Object.assign({}, DEFAULTS, userOpts || {});


    container.classList.add('hgo-root');
    if (!opts.logos) container.classList.add('hgo-sem-logos');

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

    function webglPorSoftware() {
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (!gl) return true;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const rend = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
        return /SwiftShader|llvmpipe|Softpipe|Software/i.test(rend);
      } catch (_) {
        return true;
      }
    }

    const reduzAnimacao = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const ehHeadless = !!(navigator.webdriver || /HeadlessChrome|Lighthouse/i.test(navigator.userAgent || ''));
    const iniciarGlobo = function () {
      if (webglPorSoftware()) {
        audioApi = initAudio(container, opts);
        videoApi = initVideo(container, opts);
        navApi   = initNavbarSwap(container, opts);
        return;
      }
      ensureDependencies()
        .then(function () {
          globeApi = initGlobe(container, opts);
          audioApi = initAudio(container, opts);
          videoApi = initVideo(container, opts);
          navApi   = initNavbarSwap(container, opts);
        })
        .catch(function (err) { console.error('[CapesHeroGlobo]', err); });
    };
    if (ehHeadless || reduzAnimacao) {
      audioApi = initAudio(container, opts);
      videoApi = initVideo(container, opts);
      navApi   = initNavbarSwap(container, opts);
    } else if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(iniciarGlobo, { timeout: 600 });
    } else {
      setTimeout(iniciarGlobo, 120);
    }

    return {
      destroy: function () {
        globeApi.destroy(); audioApi.destroy(); videoApi.destroy(); navApi.destroy();
        container.classList.remove('hgo-root', 'hgo-sem-logos');
        container.innerHTML = '';
      }
    };
  }

  function logos(containerEl, lista) {

    const root = containerEl && containerEl.classList && containerEl.classList.contains('hgo-root')
      ? containerEl : null;
    if (!root) return null;
    root.classList.remove('hgo-sem-logos');
    const antiga = root.querySelector('.hgo-logos-bar');
    if (antiga) antiga.remove();
    const html = logosBarHTML({ logos: lista, logosBase: DEFAULTS.logosBase });
    if (!html) return null;

    const conteudo = root.querySelector('.hgo-content');
    if (conteudo) conteudo.insertAdjacentHTML('beforebegin', html);
    else root.insertAdjacentHTML('afterbegin', html);
    return root.querySelector('.hgo-logos-bar');
  }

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

    let alvo = marca;
    if (marca.tagName === 'H1') {
      alvo = document.createElement('p');
      alvo.className = marca.className;
      while (marca.firstChild) alvo.appendChild(marca.firstChild);
      marca.replaceWith(alvo);
    }
    texto.insertBefore(bloco, alvo);

    const folha = root.querySelector('.hgo-project-logo');
    if (folha && folha.parentNode !== bloco) bloco.insertBefore(folha, nome);
    root.classList.add('hgo-com-rede');
    avisarRedimensionamento();
    return bloco;
  }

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
    cabeca.textContent = dados.titulo || tr('A Rede em números');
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
