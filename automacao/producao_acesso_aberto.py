# -*- coding: utf-8 -*-
"""
producao_acesso_aberto.py — situacao de acesso aberto por publicacao.

Cruza duas fontes que respondem perguntas diferentes:

  Unpaywall  o ARTIGO esta acessivel? (inclui copia em repositorio — green)
  DOAJ       o PERIODICO e de acesso aberto? (gold, no nivel do veiculo)

A distincao importa: se a norma pedir "publicado em revista de acesso aberto",
o teste certo e o DOAJ; se pedir "disponivel publicamente", e o Unpaywall.
Como o edital nao e explicito, gravamos os dois e deixamos a interpretacao
para quem monta o relatorio.

Uso:
    python producao_acesso_aberto.py --dry-run
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor, http_json, norm_doi, CONTATO  # noqa: E402

UNPAYWALL = 'https://api.unpaywall.org/v2/'
DOAJ = 'https://doaj.org/api/search/journals/issn:'

CAMPOS_GERIDOS = ['acesso_aberto_artigo', 'acesso_aberto_via', 'acesso_aberto_url',
                  'periodico_doaj', 'acesso_aberto']


def main():
    c = Coletor('producao_acesso_aberto',
                'Acesso aberto por artigo (Unpaywall) e por periodico (DOAJ)')

    cache_issn = {}

    for doc in c.docs('producao_cientifica'):
        d = doc.to_dict() or {}
        doi = norm_doi(d.get('doi'))
        if not doi:
            continue
        if d.get('acesso_aberto_via') and not c.forcar:
            c.inalterados += 1
            continue

        dados = {}

        # ── Unpaywall: nivel artigo ──
        try:
            u = http_json(UNPAYWALL + doi, params={'email': CONTATO})
        except RuntimeError as e:
            c.erro(f'unpaywall {doi}: {e}')
            u = None
        if u:
            melhor = u.get('best_oa_location') or {}
            dados['acesso_aberto_artigo'] = bool(u.get('is_oa'))
            dados['acesso_aberto_via'] = u.get('oa_status') or 'closed'
            dados['acesso_aberto_url'] = melhor.get('url') or ''

        # ── DOAJ: nivel periodico ──
        issn = (d.get('issn') or '').strip()
        if issn:
            if issn not in cache_issn:
                try:
                    j = http_json(DOAJ + issn)
                    cache_issn[issn] = bool((j or {}).get('total'))
                except RuntimeError:
                    cache_issn[issn] = None
            if cache_issn[issn] is not None:
                dados['periodico_doaj'] = cache_issn[issn]

        # Campo consolidado, para quem so quer um sim/nao
        if 'acesso_aberto_artigo' in dados:
            dados['acesso_aberto'] = dados['acesso_aberto_artigo'] or bool(dados.get('periodico_doaj'))

        if dados:
            c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
            print(f'  {doi[:42]:<42} via={dados.get("acesso_aberto_via","?"):<10} '
                  f'doaj={dados.get("periodico_doaj","—")}')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
