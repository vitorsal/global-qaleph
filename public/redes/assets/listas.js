/* ============================================================
 * listas.js — as listas de referência do sistema, servidas do Hosting.
 *
 * Os cinco JSONs em `/assets/dados/` existiam e ninguém os lia. Este arquivo é
 * a ponte: as telas pedem `CGT_LISTAS.instituicoes()` e recebem a lista pronta
 * para virar `<option>`.
 *
 * POR QUE LISTA FECHADA, e não campo de texto:
 * a sigla da IES é CHAVE. `redes/{rede}/diagnostico/{SIGLA}` usa a sigla como
 * id do documento, e o vínculo de cada membro casa por `ies_origem` —
 * `firestore.rules` compara as duas pontas com `casa()`. Quem digita "UFG" numa
 * tela e "U.F.G." na outra faz o Comitê Administrativo daquela instituição
 * perder a visão da rede, e ninguém entende por quê. Escolher de uma lista não
 * é conforto de digitação: é a integridade referencial que o resto do sistema
 * pressupõe.
 *
 * Cache em memória por sessão, e o Hosting já manda `max-age=3600` com
 * revalidação em segundo plano para `/assets/dados/**` — são listas que mudam
 * uma vez por ano, quando mudam. Municípios tem 441 KB e só é buscado quando
 * alguma tela realmente precisa dele.
 *
 * Falha de rede devolve lista VAZIA, nunca exceção: um cadastro que não abre é
 * pior que um cadastro sem sugestão, e a tela decide o que fazer com o vazio.
 * ============================================================ */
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
        // Não relança e não guarda o vazio: a próxima chamada tenta de novo.
        cache[arquivo] = null;
        return null;
      }
    })();
    return cache[arquivo];
  }

  /**
   * As 112 IES do Edital 13/2025, em ordem de sigla.
   *
   * `municipio` e `uf` vêm nulos de propósito — o edital traz só sigla e nome
   * por extenso, e preenchê-los de memória seria inventar dado de referência,
   * que é o pior lugar para inventar: ninguém confere o que parece certo.
   */
  async function instituicoes() {
    const j = await buscar('instituicoes.json');
    const lista = (j && j.instituicoes) || [];
    return lista.slice().sort((a, b) => String(a.sigla).localeCompare(String(b.sigla), 'pt-BR'));
  }

  /** Índice sigla -> instituição, para completar o nome a partir da escolha. */
  async function porSigla() {
    const lista = await instituicoes();
    const mapa = {};
    lista.forEach(i => { mapa[String(i.sigla).trim().toUpperCase()] = i; });
    return mapa;
  }

  /** As 33 redes aprovadas no edital, com as IES de cada uma. */
  async function redes() {
    const j = await buscar('instituicoes.json');
    return (j && j.redes) || [];
  }

  async function estados() {
    const j = await buscar('estados.json');
    return (j && j.estados) || [];
  }

  /**
   * Municípios, opcionalmente de uma UF só.
   *
   * Sempre filtre por UF numa tela: são 5.571, e um `<select>` com todos eles
   * não é escolha, é rolagem.
   */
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

  window.CGT_LISTAS = {
    instituicoes, porSigla, redes, estados, municipios, moedas, paises,
  };
})();
