/**
 * convenios-mapa.js — Mapa-múndi D3 com drill-down por país
 * para a tela /privado/projetos/capes-global/convenios/.
 *
 * Premissas:
 *  - D3 v7 e topojson-client v3 já carregados via CDN (window.d3, window.topojson).
 *  - Topologia mundial em /assets/dados/world-110m.json (Natural Earth, M49 ids).
 *  - Topologia de subdivisões via datamaps@0.5.10 — cobertura parcial; quando
 *    falta (404 ou timeout), o drill-down ainda funciona usando o contorno do
 *    país no atlas mundial.
 *
 * API:
 *   const mapa = criarMapa({ host, vazioEl, legendaEl, btnVoltar,
 *                            paisAtualEl, paisesByIso, onPaisClick });
 *   mapa.render(convenios);   // re-render quando dados mudarem
 *   mapa.back();              // volta ao mapa-múndi (zoom-out animado)
 *   mapa.destroy();
 */

const WORLD_TOPO_URL = '/assets/dados/world-110m.json';
const SUBDIV_TOPO_URL = (iso3) => `https://cdn.jsdelivr.net/npm/datamaps@0.5.10/src/js/data/${iso3.toLowerCase()}.topo.json`;
const SUBDIV_FETCH_TIMEOUT_MS = 5000;
const TRANSITION_MS = 750;

// M49 (numeric, padded a 3 dígitos) → ISO3, derivado de world-110m.json.
// Países sem ISO3 conhecido (territórios sem soberania reconhecida ou sem
// entrada em paises.json) são propositalmente omitidos.
const M49_TO_ISO3 = {
  '004': 'AFG', '008': 'ALB', '010': null,  '012': 'DZA', '024': 'AGO',
  '031': 'AZE', '032': 'ARG', '036': 'AUS', '040': 'AUT', '044': 'BHS',
  '050': 'BGD', '051': 'ARM', '056': 'BEL', '064': 'BTN', '068': 'BOL',
  '070': 'BIH', '072': 'BWA', '076': 'BRA', '084': 'BLZ', '090': 'SLB',
  '096': 'BRN', '100': 'BGR', '104': 'MMR', '108': 'BDI', '112': 'BLR',
  '116': 'KHM', '120': 'CMR', '124': 'CAN', '140': 'CAF', '144': 'LKA',
  '148': 'TCD', '152': 'CHL', '156': 'CHN', '158': 'TWN', '170': 'COL',
  '178': 'COG', '180': 'COD', '188': 'CRI', '191': 'HRV', '192': 'CUB',
  '196': 'CYP', '203': 'CZE', '204': 'BEN', '208': 'DNK', '214': 'DOM',
  '218': 'ECU', '222': 'SLV', '226': 'GNQ', '231': 'ETH', '232': 'ERI',
  '233': 'EST', '238': null,  '242': 'FJI', '246': 'FIN', '250': 'FRA',
  '260': null,  '262': 'DJI', '266': 'GAB', '268': 'GEO', '270': 'GMB',
  '275': 'PSE', '276': 'DEU', '288': 'GHA', '300': 'GRC', '304': null,
  '320': 'GTM', '324': 'GIN', '328': 'GUY', '332': 'HTI', '340': 'HND',
  '348': 'HUN', '352': 'ISL', '356': 'IND', '360': 'IDN', '364': 'IRN',
  '368': 'IRQ', '372': 'IRL', '376': 'ISR', '380': 'ITA', '384': 'CIV',
  '388': 'JAM', '392': 'JPN', '398': 'KAZ', '400': 'JOR', '404': 'KEN',
  '408': 'PRK', '410': 'KOR', '414': 'KWT', '417': 'KGZ', '418': 'LAO',
  '422': 'LBN', '426': 'LSO', '428': 'LVA', '430': 'LBR', '434': 'LBY',
  '440': 'LTU', '442': 'LUX', '450': 'MDG', '454': 'MWI', '458': 'MYS',
  '466': 'MLI', '478': 'MRT', '484': 'MEX', '496': 'MNG', '498': 'MDA',
  '499': 'MNE', '504': 'MAR', '508': 'MOZ', '512': 'OMN', '516': 'NAM',
  '524': 'NPL', '528': 'NLD', '540': null,  '548': 'VUT', '554': 'NZL',
  '558': 'NIC', '562': 'NER', '566': 'NGA', '578': 'NOR', '586': 'PAK',
  '591': 'PAN', '598': 'PNG', '600': 'PRY', '604': 'PER', '608': 'PHL',
  '616': 'POL', '620': 'PRT', '624': 'GNB', '626': 'TLS', '630': null,
  '634': 'QAT', '642': 'ROU', '643': 'RUS', '646': 'RWA', '682': 'SAU',
  '686': 'SEN', '688': 'SRB', '694': 'SLE', '703': 'SVK', '704': 'VNM',
  '705': 'SVN', '706': 'SOM', '710': 'ZAF', '716': 'ZWE', '724': 'ESP',
  '728': 'SSD', '729': 'SDN', '732': null,  '740': 'SUR', '748': 'SWZ',
  '752': 'SWE', '756': 'CHE', '760': 'SYR', '762': 'TJK', '764': 'THA',
  '768': 'TGO', '780': 'TTO', '784': 'ARE', '788': 'TUN', '792': 'TUR',
  '795': 'TKM', '800': 'UGA', '804': 'UKR', '807': 'MKD', '818': 'EGY',
  '826': 'GBR', '834': 'TZA', '840': 'USA', '854': 'BFA', '858': 'URY',
  '860': 'UZB', '862': 'VEN', '887': 'YEM', '894': 'ZMB',
};

// Paleta sequencial com alto contraste para modo claro e escuro.
// No modo claro: terra neutra em branco puro (#FFFFFF) sobre oceano azul suave (#E3EDF7),
// bordas nítidas em cinza ardósia (#94A3B8) e paleta de convênios em tons vivos de azul.
const COR_NEUTRA_LIGHT = '#FFFFFF';
const COR_NEUTRA_DARK  = '#2A2A2A';
const COR_BORDA_LIGHT  = '#94A3B8';
const COR_BORDA_DARK   = '#1A1A1A';
const PALETA_LIGHT = ['#60A5FA', '#2563EB', '#1D4ED8', '#1E3A8A', '#0F172A'];
const PALETA_DARK  = ['#1B2A4E', '#2A4474', '#3C6BAE', '#4D8FD7', '#62B0F0'];

const CONTINENTES = {
  america_latina_caribe: { nome: 'América Latina/Caribe', cor: '#0D9488', baseLight: '#CCFBF1', baseDark: '#134E4A' },
  america_norte:         { nome: 'América do Norte',      cor: '#0284C7', baseLight: '#E0F2FE', baseDark: '#0C4A6E' },
  europa:                { nome: 'Europa',                cor: '#2563EB', baseLight: '#DBEAFE', baseDark: '#1E3A8A' },
  africa:                { nome: 'África',                cor: '#7C3AED', baseLight: '#EDE9FE', baseDark: '#3B0764' },
  asia:                  { nome: 'Ásia',                  cor: '#DC2626', baseLight: '#FEE2E2', baseDark: '#450A0A' },
  oceania:               { nome: 'Oceania',               cor: '#16A34A', baseLight: '#DCFCE7', baseDark: '#14532D' },
};

const BLOCOS_ECONOMICOS = {
  uniao_europeia: {
    nome: 'União Europeia',
    cor: '#2563EB',
    baseLight: '#DBEAFE',
    baseDark: '#1E3A8A',
    paises: new Set(['AUT','BEL','BGR','HRV','CYP','CZE','DNK','EST','FIN','FRA','DEU','GRC','HUN','IRL','ITA','LVA','LTU','LUX','MLT','NLD','POL','PRT','ROU','SVK','SVN','ESP','SWE'])
  },
  brics: {
    nome: 'BRICS',
    cor: '#D97706',
    baseLight: '#FEF3C7',
    baseDark: '#451A03',
    paises: new Set(['BRA','RUS','IND','CHN','ZAF','SAU','EGY','ARE','ETH','IRN'])
  },
  mercosul: {
    nome: 'Mercosul',
    cor: '#059669',
    baseLight: '#D1FAE5',
    baseDark: '#064E3B',
    paises: new Set(['BRA','ARG','PRY','URY','BOL','VEN'])
  },
};

// Cache em memória dos TopoJSON carregados.
const topoCache = new Map();

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function isDark() {
  return document.documentElement.classList.contains('darkmode');
}

function ensureTip() {
  let tt = document.getElementById('cv-tip');
  if (!tt) {
    tt = document.createElement('div');
    tt.id = 'cv-tip';
    document.body.appendChild(tt);
  }
  return tt;
}

function moveTip(tt, ev) {
  const w = tt.offsetWidth || 200;
  const h = tt.offsetHeight || 40;
  const margem = 12;
  let x = ev.clientX + 14;
  let y = ev.clientY - h - 8;
  if (x + w > window.innerWidth - margem) x = ev.clientX - w - 14;
  if (y < margem) y = ev.clientY + 18;
  tt.style.left = x + 'px';
  tt.style.top  = y + 'px';
}

function showTip(tt, html, ev) {
  tt.innerHTML = html;
  tt.classList.add('cv-tip-on');
  moveTip(tt, ev);
}

function hideTip(tt) {
  tt.classList.remove('cv-tip-on');
}

function fetchComTimeout(url, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).finally(() => clearTimeout(t));
}

async function carregarTopo(url) {
  if (topoCache.has(url)) return topoCache.get(url);
  const resp = await fetchComTimeout(url, SUBDIV_FETCH_TIMEOUT_MS);
  if (!resp.ok) {
    const e = new Error(`HTTP ${resp.status}`);
    e.status = resp.status;
    throw e;
  }
  const json = await resp.json();
  topoCache.set(url, json);
  return json;
}

// Escala quantizada: 0 = neutro; 1 = paleta[0]; 2 = [1]; 3-4 = [2]; 5-9 = [3]; 10+ = [4].
function corPorContagem(n, paleta, neutra) {
  if (!n) return neutra;
  if (n === 1) return paleta[0];
  if (n === 2) return paleta[1];
  if (n <= 4)  return paleta[2];
  if (n <= 9)  return paleta[3];
  return paleta[4];
}

function pintaLegenda(legendaEl) {
  const dark = isDark();
  const paleta = dark ? PALETA_DARK : PALETA_LIGHT;
  legendaEl.querySelectorAll('.sw').forEach(sw => {
    const n = Number(sw.dataset.n);
    sw.style.background = corPorContagem(n, paleta, dark ? COR_NEUTRA_DARK : COR_NEUTRA_LIGHT);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Factory
// ─────────────────────────────────────────────────────────────────────────────

export function criarMapa(opts) {
  const {
    host, vazioEl, legendaEl, btnVoltar, paisAtualEl,
    paisesByIso = {}, onPaisClick = () => {}, onRegiaoClick = () => {},
  } = opts;

  const d3 = window.d3;
  const topojson = window.topojson;
  if (!d3 || !topojson) {
    throw new Error('D3 v7 e topojson-client v3 são requeridos no escopo global.');
  }

  let convenios = [];
  let countriesGeo = null;       // GeoJSON FeatureCollection
  let countryFeatById = {};      // { iso3: feature }
  let svg = null;
  let gPaises = null;            // <g> de países (mundo)
  let gZoom = null;              // <g> wrapper de zoom (mundo + drill)
  let projection = null;
  let pathGen = null;
  let largura = 0, altura = 0;
  let nivel = 'mundo';           // 'mundo' | 'pais'
  let paisAtualIso = null;
  let modoVisao = 'paises';      // 'paises' | 'regioes'
  let regiaoAtiva = '';          // '' | chave de BLOCOS_MAPA
  let resizeObs = null;
  let darkObs = null;
  const tip = ensureTip();

  function continenteDoPais(iso) {
    if (!iso) return null;
    const meta = paisesByIso[iso] || {};
    return meta.regiao || null;
  }

  function blocoDoPais(iso) {
    if (!iso) return null;
    if (regiaoAtiva && BLOCOS_ECONOMICOS[regiaoAtiva] && BLOCOS_ECONOMICOS[regiaoAtiva].paises.has(iso)) {
      return regiaoAtiva;
    }
    for (const k of Object.keys(BLOCOS_ECONOMICOS)) {
      if (BLOCOS_ECONOMICOS[k].paises.has(iso)) return k;
    }
    return null;
  }

  function pertenceAoGrupo(iso, chave) {
    if (!iso || !chave) return false;
    if (modoVisao === 'continentes') {
      const meta = paisesByIso[iso] || {};
      return meta.regiao === chave;
    }
    if (modoVisao === 'blocos') {
      const b = BLOCOS_ECONOMICOS[chave];
      return b ? b.paises.has(iso) : false;
    }
    return false;
  }

  function dimensoes() {
    const r = host.getBoundingClientRect();
    largura = Math.max(320, Math.round(r.width));
    altura  = Math.max(280, Math.round(r.height));
  }

  function montarSvg() {
    host.innerHTML = '';
    if (vazioEl) { vazioEl.style.display = 'none'; }
    dimensoes();
    svg = d3.select(host).append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')
      .attr('role', 'presentation');
    gZoom = svg.append('g').attr('class', 'cv-mapa-zoom');
    gPaises = gZoom.append('g').attr('class', 'cv-mapa-paises');
  }

  function rebuildProjection() {
    projection = d3.geoNaturalEarth1()
      .fitExtent([[8, 8], [largura - 8, altura - 8]], countriesGeo);
    pathGen = d3.geoPath(projection);
  }

  function pintar() {
    const dark = isDark();
    const paleta = dark ? PALETA_DARK : PALETA_LIGHT;
    const neutra = dark ? COR_NEUTRA_DARK : COR_NEUTRA_LIGHT;
    const borda  = dark ? COR_BORDA_DARK  : COR_BORDA_LIGHT;

    const cont = {};
    const porPais = {};
    convenios.forEach(c => {
      const iso = c.pais_iso3;
      if (!iso) return;
      cont[iso] = (cont[iso] || 0) + 1;
      (porPais[iso] = porPais[iso] || []).push(c);
    });

    if (modoVisao === 'continentes') {
      gPaises.selectAll('path.cv-mapa-pais')
        .attr('fill', d => {
          const iso = d._iso;
          const reg = continenteDoPais(iso);
          const cfg = reg && CONTINENTES[reg];
          if (!cfg) return neutra;
          const n = cont[iso] || 0;
          return n > 0 ? cfg.cor : (dark ? cfg.baseDark : cfg.baseLight);
        })
        .attr('stroke', borda)
        .attr('opacity', d => {
          if (!regiaoAtiva) return 1;
          return pertenceAoGrupo(d._iso, regiaoAtiva) ? 1 : 0.2;
        });
    } else if (modoVisao === 'blocos') {
      gPaises.selectAll('path.cv-mapa-pais')
        .attr('fill', d => {
          const iso = d._iso;
          const b = blocoDoPais(iso);
          const cfg = b && BLOCOS_ECONOMICOS[b];
          if (!cfg) return neutra;
          const n = cont[iso] || 0;
          return n > 0 ? cfg.cor : (dark ? cfg.baseDark : cfg.baseLight);
        })
        .attr('stroke', borda)
        .attr('opacity', d => {
          if (!regiaoAtiva) return 1;
          return pertenceAoGrupo(d._iso, regiaoAtiva) ? 1 : 0.18;
        });
    } else {
      gPaises.selectAll('path.cv-mapa-pais')
        .attr('fill', d => corPorContagem(cont[d._iso] || 0, paleta, neutra))
        .attr('stroke', borda)
        .attr('opacity', d => {
          if (nivel === 'pais' && paisAtualIso) {
            return d._iso === paisAtualIso ? 1 : 0.18;
          }
          return 1;
        });
    }

    if (legendaEl) pintaLegenda(legendaEl);
    return { cont, porPais };
  }

  function tooltipHtml(iso, n, porPais) {
    const meta = paisesByIso[iso] || {};
    const nome = meta.nome || iso;
    if (modoVisao === 'continentes') {
      const reg = continenteDoPais(iso);
      const cfg = reg && CONTINENTES[reg];
      const nomeCont = cfg ? cfg.nome : 'Continente não informado';
      return `<strong>${nome}</strong><div class="cv-tip-sub">${nomeCont} · ${n} convênio${n === 1 ? '' : 's'}</div>`;
    }
    if (modoVisao === 'blocos') {
      const blocos = Object.keys(BLOCOS_ECONOMICOS).filter(k => BLOCOS_ECONOMICOS[k].paises.has(iso)).map(k => BLOCOS_ECONOMICOS[k].nome);
      const txtBlocos = blocos.length ? blocos.join(', ') : 'Sem bloco cadastrado';
      return `<strong>${nome}</strong><div class="cv-tip-sub">${txtBlocos} · ${n} convênio${n === 1 ? '' : 's'}</div>`;
    }
    if (!n) return `<strong>${nome}</strong><div class="cv-tip-sub">Sem convênios</div>`;
    const tipos = {};
    (porPais[iso] || []).forEach(c => {
      const t = c._tipoLabel || c.tipo || 'outro';
      tipos[t] = (tipos[t] || 0) + 1;
    });
    const top = Object.entries(tipos).sort((a, b) => b[1] - a[1]).slice(0, 2)
      .map(([t]) => t).join(', ');
    return `<strong>${nome}</strong><div class="cv-tip-sub">${n} convênio${n === 1 ? '' : 's'}${top ? ' · ' + top : ''}</div>`;
  }

  function bindHover(sel, cont, porPais) {
    sel
      .on('mousemove', (ev, d) => {
        const n = cont[d._iso] || 0;
        showTip(tip, tooltipHtml(d._iso, n, porPais), ev);
      })
      .on('mouseleave', () => hideTip(tip));
  }

  function bindClick(sel, cont) {
    sel.on('click', (ev, d) => {
      ev.stopPropagation();
      if (!d || !d._iso) return;
      if (modoVisao === 'continentes') {
        const c = continenteDoPais(d._iso);
        if (c) onRegiaoClick(c);
        return;
      }
      if (modoVisao === 'blocos') {
        const b = blocoDoPais(d._iso);
        if (b) onRegiaoClick(b);
        return;
      }
      if (nivel === 'pais' && paisAtualIso === d._iso) {
        back();
        onPaisClick(null);
        return;
      }
      const n = cont[d._iso] || 0;
      if (n > 0) {
        drillTo(d._iso, d);
        onPaisClick(d._iso);
      } else {
        onPaisClick(d._iso);
      }
    });
  }

  // ── Render principal ─────────────────────────────────────────────────────
  async function render(novosConvenios) {
    convenios = Array.isArray(novosConvenios) ? novosConvenios : [];

    if (!countriesGeo) {
      try {
        if (vazioEl) vazioEl.style.display = 'flex';
        const topo = await carregarTopo(WORLD_TOPO_URL);
        const fc = topojson.feature(topo, topo.objects.countries);
        // Anota cada feature com seu ISO3.
        fc.features.forEach(f => {
          const id = String(f.id || '').padStart(3, '0');
          f._iso = M49_TO_ISO3[id] || null;
        });
        countriesGeo = fc;
        countriesGeo.features.forEach(f => { if (f._iso) countryFeatById[f._iso] = f; });
      } catch (err) {
        console.error('[convenios-mapa] topo mundial:', err);
        if (vazioEl) {
          vazioEl.style.display = 'flex';
          vazioEl.textContent = 'Falha ao carregar topologia mundial.';
        }
        return;
      }
    }

    if (!svg) montarSvg();
    rebuildProjection();

    const sel = gPaises.selectAll('path.cv-mapa-pais')
      .data(countriesGeo.features.filter(f => f.geometry), d => d.id);

    sel.exit().remove();

    const enter = sel.enter().append('path')
      .attr('class', 'cv-mapa-pais')
      .attr('stroke-width', 0.6);

    const todos = enter.merge(sel);
    todos.attr('d', pathGen);

    const { cont, porPais } = pintar();
    bindHover(todos, cont, porPais);
    bindClick(todos, cont);
    if (legendaEl) legendaEl.hidden = modoVisao !== 'paises';

    iniciarObservers();
  }

  function setModoVisao(novoModo, novaRegiao) {
    modoVisao = (novoModo === 'continentes' || novoModo === 'blocos') ? novoModo : 'paises';
    regiaoAtiva = novaRegiao || '';
    if ((modoVisao === 'continentes' || modoVisao === 'blocos') && nivel === 'pais') {
      back();
    }
    if (!svg || !gPaises) return;
    const { cont, porPais } = pintar();
    const todos = gPaises.selectAll('path.cv-mapa-pais');
    bindHover(todos, cont, porPais);
    bindClick(todos, cont);
    if (legendaEl) legendaEl.hidden = modoVisao !== 'paises';
  }

  // ── Drill-down ──────────────────────────────────────────────────────────
  async function drillTo(iso3, feature) {
    if (!feature) feature = countryFeatById[iso3];
    if (!feature) return;
    nivel = 'pais';
    paisAtualIso = iso3;

    if (paisAtualEl) {
      const meta = paisesByIso[iso3] || {};
      paisAtualEl.textContent = meta.nome || iso3;
      paisAtualEl.hidden = false;
      paisAtualEl.style.display = 'inline-flex';
    }
    if (btnVoltar) {
      btnVoltar.hidden = false;
      btnVoltar.style.display = 'inline-flex';
    }

    gZoom.selectAll('g.cv-mapa-subdiv').remove();

    // Calcula transformação para enquadrar o país
    const [[x0, y0], [x1, y1]] = pathGen.bounds(feature);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const k = Math.min(8, 0.92 / Math.max(dx / largura, dy / altura));
    const tx = (largura - k * (x0 + x1)) / 2;
    const ty = (altura  - k * (y0 + y1)) / 2;

    // Anima transform do <g> de zoom
    gZoom.transition().duration(TRANSITION_MS)
      .attr('transform', `translate(${tx},${ty}) scale(${k})`)
      .attr('stroke-width', 1 / k);

    // Atenua países diferentes do alvo
    gPaises.selectAll('path.cv-mapa-pais')
      .transition().duration(TRANSITION_MS)
      .attr('opacity', d => d._iso === iso3 ? 1 : 0.18);

    // Tenta carregar subdivisões em paralelo (não bloqueia o zoom)
    try {
      const topo = await carregarTopo(SUBDIV_TOPO_URL(iso3));
      const objKey = Object.keys(topo.objects)[0];
      const subFc = topojson.feature(topo, topo.objects[objKey]);

      // Projeção dedicada ao país (encaixa subdivisões nas mesmas coordenadas)
      const subProj = d3.geoMercator().fitExtent([[x0, y0], [x1, y1]], subFc);
      const subPath = d3.geoPath(subProj);

      const gSub = gZoom.append('g').attr('class', 'cv-mapa-subdiv');
      gSub.selectAll('path').data(subFc.features).enter().append('path')
        .attr('d', subPath)
        .attr('fill', 'none')
        .attr('stroke', isDark() ? '#5C7A99' : '#1565C0')
        .attr('stroke-width', 0.6 / k)
        .attr('opacity', 0)
        .transition().duration(400).delay(TRANSITION_MS / 2)
        .attr('opacity', 0.85);
    } catch (err) {
      // 404 ou timeout: drill sem subdivisões. Não emite ruído de erro
      // porque a cobertura do datamaps@0.5.10 é incompleta por design.
      if (err && err.status !== 404 && err.name !== 'AbortError') {
        console.warn('[convenios-mapa] subdiv', iso3, err);
      }
    }
  }

  function back() {
    if (nivel !== 'pais') return;
    nivel = 'mundo';
    paisAtualIso = null;
    if (paisAtualEl) {
      paisAtualEl.hidden = true;
      paisAtualEl.style.display = 'none';
    }
    if (btnVoltar) {
      btnVoltar.hidden = true;
      btnVoltar.style.display = 'none';
    }

    gZoom.transition().duration(TRANSITION_MS)
      .attr('transform', 'translate(0,0) scale(1)')
      .attr('stroke-width', 1);

    gPaises.selectAll('path.cv-mapa-pais')
      .transition().duration(TRANSITION_MS)
      .attr('opacity', 1);

    // Remove subdivisões ao final da transição
    gZoom.selectAll('g.cv-mapa-subdiv')
      .transition().duration(TRANSITION_MS).attr('opacity', 0)
      .remove();
  }

  function iniciarObservers() {
    if (!resizeObs) {
      resizeObs = new ResizeObserver(() => {
        const prev = `${largura}x${altura}`;
        dimensoes();
        if (`${largura}x${altura}` === prev) return;
        if (svg) svg.attr('viewBox', `0 0 ${largura} ${altura}`);
        rebuildProjection();
        gPaises.selectAll('path.cv-mapa-pais').attr('d', pathGen);
        // Se está em drill, refaz a transformação
        if (nivel === 'pais' && paisAtualIso) {
          const f = countryFeatById[paisAtualIso];
          if (f) {
            const [[x0, y0], [x1, y1]] = pathGen.bounds(f);
            const k = Math.min(8, 0.92 / Math.max((x1 - x0) / largura, (y1 - y0) / altura));
            const tx = (largura - k * (x0 + x1)) / 2;
            const ty = (altura  - k * (y0 + y1)) / 2;
            gZoom.attr('transform', `translate(${tx},${ty}) scale(${k})`);
          }
        }
      });
      resizeObs.observe(host);
    }
    if (!darkObs) {
      darkObs = new MutationObserver(() => { pintar(); });
      darkObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function destroy() {
    if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
    if (darkObs)   { darkObs.disconnect();   darkObs = null;   }
    if (svg) { svg.remove(); svg = null; }
  }

  if (btnVoltar) {
    btnVoltar.addEventListener('click', () => {
      back();
      onPaisClick(null);
    });
  }

  return { render, back, destroy, drillTo, setModoVisao, getPaisAtual: () => paisAtualIso };
}
