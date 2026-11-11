
(function () {
  'use strict';

  const BASE = '/assets/dados/';
  const cache = {};

  async function buscar(arquivo) {
    if (cache[arquivo]) return cache[arquivo];
    cache[arquivo] = (async () => {
      try {
        const r = await fetch(BASE + arquivo, { cache: 'default' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return await r.json();
      } catch (e) {
        console.warn('[CGT] falha ao ler ' + arquivo + ':', e && e.message ? e.message : e);

        cache[arquivo] = null;
        return null;
      }
    })();
    return cache[arquivo];
  }

  async function instituicoes() {
    const j = await buscar('instituicoes.json');
    const lista = (j && j.instituicoes) || [];
    return lista.slice().sort((a, b) => String(a.sigla).localeCompare(String(b.sigla), 'pt-BR'));
  }

  async function porSigla() {
    const lista = await instituicoes();
    const mapa = {};
    lista.forEach(i => { mapa[String(i.sigla).trim().toUpperCase()] = i; });
    return mapa;
  }

  async function redes() {
    const j = await buscar('instituicoes.json');
    return (j && j.redes) || [];
  }

  async function estados() {
    const j = await buscar('estados.json');
    return (j && j.estados) || [];
  }

  async function municipios(uf) {
    const j = await buscar('municipios.json');
    const lista = (j && j.municipios) || [];
    if (!uf) return lista;
    const alvo = String(uf).trim().toUpperCase();
    return lista.filter(m => String(m.uf).toUpperCase() === alvo);
  }

  async function moedas() {
    const j = await buscar('moedas.json');
    return (j && j.moedas) || [];
  }

  async function paises() {
    const j = await buscar('paises.json');
    return (j && j.paises) || [];
  }

  async function ods() {
    const j = await buscar('ods.json');
    const lista = (j && j.ods) || [];
    return lista.slice().sort((a, b) => a.num - b.num);
  }

  async function odsPorNumero() {
    const mapa = {};
    (await ods()).forEach((o) => { mapa[o.num] = o.nome; });
    return mapa;
  }

  async function politicas() {
    const j = await buscar('politicas.json');
    const lista = (j && j.politicas) || [];
    return lista.slice().sort((a, b) =>
      String(a.sigla).localeCompare(String(b.sigla), 'pt-BR'));
  }

  async function politicaPorSigla() {
    const mapa = {};
    (await politicas()).forEach((p) => { mapa[String(p.sigla).trim().toUpperCase()] = p.nome; });
    return mapa;
  }

  let _mapaRegiao = null;

  async function regioes() {
    const j = await buscar('paises-regiao.json');
    return j || {};
  }

  function chaveNome(x) {
    return String(x || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  async function carregarRegioes() {
    if (_mapaRegiao) return _mapaRegiao;
    const [lista, tabela] = await Promise.all([
      paises().catch(() => []),
      regioes().catch(() => ({})),
    ]);
    const porIso = {};
    Object.keys((tabela && tabela.regioes) || {}).forEach(reg => {
      (tabela.regioes[reg] || []).forEach(iso => { porIso[iso] = reg; });
    });

    ((tabela && tabela.brics) || []).forEach(iso => { porIso[iso] = 'brics'; });

    const mapa = new Map();
    (lista || []).forEach(p => {
      const reg = porIso[p.iso3];
      if (!reg) return;
      mapa.set(chaveNome(p.nome), reg);
      if (p.nome_en) mapa.set(chaveNome(p.nome_en), reg);
    });
    _mapaRegiao = mapa;
    return mapa;
  }

  async function regiaoDoPais(nome) {
    const mapa = await carregarRegioes();
    return mapa.get(chaveNome(nome)) || null;
  }

  const NOTA_BRICS = 'A linha BRICS usa a composição vigente do bloco '
    + '(11 países, após a ampliação de 2024-2025) em todo o período, '
    + 'inclusive no histórico anterior à entrada de cada país. Cada continente '
    + 'exclui os países do BRICS, como pede o Anexo III (6.2.8).';

  window.CGT_LISTAS = {
    instituicoes, porSigla, redes, estados, municipios, moedas, paises,
    ods, odsPorNumero, politicas, politicaPorSigla,
    regioes, regiaoDoPais, carregarRegioes, NOTA_BRICS,
  };
})();
