# -*- coding: utf-8 -*-
"""
ppgs_traducao.py — verifica se a pagina do PPG tem versao em outro idioma.

Alimenta `comunicacao_ppgs` (`traduzido`, `idiomas`, `link`), que e prova do
Item 12.1.12.b do Edital. E um indicador que envelhece sozinho: a pagina sai
do ar, a traducao e removida, o link muda — e ninguem percebe ate a auditoria.

A deteccao vem da RECEITA do dominio (`receitas_scraping/{dominio}`), nao de
uma heuristica global:

  hreflang   <link rel="alternate" hreflang="en"> — o jeito correto
  rota       /en, /en-us, ?lang=en
  seletor    regex que captura o href do trocador de idioma

Sem receita, tenta hreflang e as rotas padrao — funciona na maioria dos CMS
modernos e, quando nao funciona, o dominio ja esta na fila da plataforma pelo
`ppgs_urls.py`.

Toda requisicao passa por `_lib/web.py`: robots.txt respeitado, um acesso a
cada 2s por dominio, cache diario. Estamos lendo site de universidade alheia.

Depende de `link_original`. Sem ele nao ha por onde comecar — rode antes o
`ppgs_urls.py`.

Uso:
    python ppgs_traducao.py --dry-run
"""

import os
import re
import sys
from datetime import datetime, timezone
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor  # noqa: E402
from _lib import contexto         # noqa: E402
from _lib import receitas         # noqa: E402
from _lib import web              # noqa: E402

ROTAS_PADRAO = ['/en', '/en-us', '/english', '/es', '/fr']

CAMPOS_GERIDOS = ['traduzido', 'idiomas', 'link', 'traducao_confianca',
                  'traducao_verificada_em', 'link_original_ok']


def main():
    c = Coletor('ppgs_traducao',
                'Verifica versao em lingua estrangeira das paginas de PPG')

    db = contexto.db()
    todas = receitas.carregar_todas(db)
    agora = datetime.now(timezone.utc).isoformat(timespec='seconds')
    print(f'  receitas: {", ".join(sorted(todas)) or "(nenhuma — usando padrao)"}')
    print()

    for doc in c.docs('comunicacao_ppgs'):
        d = doc.to_dict() or {}
        base = (d.get('link_original') or '').strip()
        ppg = d.get('ppg') or doc.id
        if not base.startswith(('http://', 'https://')):
            c.aviso(f'sem link_original: {ppg[:50]}')
            continue
        if d.get('traducao_verificada_em') and not c.forcar:
            c.inalterados += 1
            continue

        dom = d.get('dominio') or web.dominio_de(base)
        r = todas.get(dom) or {}

        pag = web.buscar(base)
        if not pag['ok'] or not pag['html']:
            c.aviso(f'pagina nao respondeu ({pag["motivo"]}): {ppg[:42]}')
            c.gravar(doc.reference, {
                'link_original_ok': False,
                'traducao_confianca': 'origem_indisponivel',
                'traducao_verificada_em': agora,
            }, CAMPOS_GERIDOS, atual=d)
            continue

        html, final = pag['html'], pag['url_final']
        deteccao = r.get('deteccao', 'hreflang')
        achados, confianca = {}, ''

        # 1. hreflang — sinal forte, sempre tentado primeiro
        achados = receitas.idiomas_por_hreflang(html, final)
        if achados:
            confianca = 'hreflang'

        # 2. seletor da receita
        if not achados and deteccao == 'seletor':
            achados = receitas.idiomas_por_seletor(html, final, r)
            if achados:
                confianca = 'seletor_da_receita'

        # 3. rotas convencionais — sinal fraco
        if not achados:
            raiz = f'{urlparse(final).scheme}://{urlparse(final).netloc}'
            for rota in (r.get('rotas_idioma') or ROTAS_PADRAO):
                alvo = raiz + rota if rota.startswith('/') else final + rota
                res = web.buscar(alvo)
                if not res['ok'] or not res['html']:
                    continue
                lang = re.search(r'<html[^>]+lang=["\']([a-zA-Z-]+)', res['html'], re.I)
                cod = (lang.group(1).split('-')[0].lower() if lang else '')
                if cod in receitas.IDIOMAS and cod != 'pt':
                    achados[receitas.IDIOMAS[cod]] = res['url_final']
                    confianca = 'rota_convencional'
                    break

        dados = {
            'link_original_ok': True,
            'traduzido': bool(achados),
            'idiomas': sorted(achados.keys()),
            'traducao_confianca': confianca or 'nao_encontrada',
            'traducao_verificada_em': agora,
        }
        if achados and not d.get('link'):
            dados['link'] = list(achados.values())[0]

        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
        marca = 'OK ' if achados else '-- '
        print(f'  {marca} {ppg[:42]:<42} {", ".join(dados["idiomas"]) or "sem traducao":<24} '
              f'({dados["traducao_confianca"]})')

    # O cache diario nao precisa sobreviver a semana.
    apagadas = web.limpar_cache_antigo(dias=3)
    if apagadas:
        print(f'\n  cache: {apagadas} dia(s) antigo(s) removido(s)')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
