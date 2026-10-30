/**
 * pedido-catalogo.js — achar o item do catálogo a que um pedido se refere.
 *
 * Escrito à mão, por cima do `pedido-itens.js`, que é GERADO. É o mesmo motivo
 * pelo qual o dicionário de tradução dos campos também vai morar fora do
 * arquivo gerado: quando a próxima retificação do edital chegar do repositório
 * de origem, ela sobrescreve o gerado inteiro, e o que estiver escrito lá
 * dentro à mão vai junto.
 *
 * O PROBLEMA QUE ISTO RESOLVE
 *
 * Até agora a chave de junção entre o pedido gravado e o catálogo era o
 * `item` — o título em português, por extenso:
 *
 *   lista.find(x => x.item === i.value)          (pedido-novo.js)
 *   itens.find(x => x.item === txt(p.item))      (capes-pedidos.js)
 *
 * Comparação de string com o texto que o edital escreveu. Enquanto o título
 * não muda, funciona. Mas o título muda em duas situações previsíveis: numa
 * retificação do edital, e ao traduzir a tela para outro idioma. Nas duas, o
 * `find` passa a devolver `null` para TODO pedido já gravado — o painel com a
 * norma do item fica vazio para quem aprova, e as `obrigacoes` que o
 * beneficiário recebe por e-mail deixam de ser derivadas.
 *
 * Cada item do catálogo ganhou um `id` estável, congelado no arquivo. É por
 * ele que se casa agora.
 *
 * POR QUE O TÍTULO CONTINUA SENDO GRAVADO
 *
 * `item_id` é novo: nenhum pedido feito antes de hoje tem esse campo. O
 * resolvedor tenta o id primeiro e cai no título, que é tudo que os pedidos
 * antigos têm. Não há migração de dados, e não pode haver: o pedido é peça de
 * prestação de contas, e reescrever em massa o que já foi enviado à CAPES é
 * exatamente o que uma auditoria não quer ver.
 *
 * O título também segue indo para o banco porque ele é o que uma pessoa lê ao
 * abrir o documento no console do Firestore, e porque a exportação para a
 * CAPES é sempre em português — um `item_id` sozinho não diz nada a ninguém.
 */
(function () {
  'use strict';

  /** Índice id -> item, montado uma vez. Inclui os vedados. */
  var PORID = null;

  function indexar() {
    if (PORID) return PORID;
    PORID = Object.create(null);
    [window.CGT_PEDIDO_ITENS, window.CGT_PEDIDO_VEDADOS].forEach(function (mapa) {
      Object.keys(mapa || {}).forEach(function (rubrica) {
        (mapa[rubrica] || []).forEach(function (item) {
          if (item && item.id) PORID[item.id] = item;
        });
      });
    });
    return PORID;
  }

  /**
   * O item do catálogo referido por `ref`, ou null.
   *
   * `ref` é o documento do pedido (`{ item_id, item }`) ou o título solto.
   * `rubrica` restringe a busca por título — dois itens de rubricas diferentes
   * podem ter o mesmo nome, e sem ela a busca por texto ficaria ambígua.
   *
   * A busca por `id` NÃO se restringe à rubrica, de propósito: o id é único no
   * catálogo inteiro, e um pedido cuja rubrica foi renomeada continua achando
   * o seu item. É estritamente mais robusto do que a busca por título, que
   * depende das duas strings.
   */
  function achar(rubrica, ref) {
    if (!ref) return null;
    var id = typeof ref === 'string' ? '' : String(ref.item_id || '');
    if (id) {
      var porId = indexar()[id];
      if (porId) return porId;
      // Id gravado que o catálogo não conhece mais: o item saiu numa
      // retificação. Cai no título, que ainda pode casar.
    }

    var titulo = typeof ref === 'string' ? ref : String(ref.item || '');
    if (!titulo) return null;

    var lista = (window.CGT_PEDIDO_ITENS || {})[rubrica] || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i] && lista[i].item === titulo) return lista[i];
    }
    return null;
  }

  /** O item de uma rubrica com este `id`, para o formulário. */
  function acharPorId(id) {
    return (id && indexar()[String(id)]) || null;
  }

  window.CGT_PEDIDO_CATALOGO = {
    achar: achar,
    acharPorId: acharPorId,
  };
})();
