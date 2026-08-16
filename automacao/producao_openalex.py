# -*- coding: utf-8 -*-
"""
producao_openalex.py — enriquece cgt_producao_cientifica pelo OpenAlex.

Busca cada publicacao que tem DOI e preenche os metadados bibliograficos.
E o coletor de maior retorno do sistema: um unico endpoint resolve titulo,
autores com afiliacao normalizada (ROR), periodico, ISSN, volume, fascículo,
paginas, ano, tipo, idioma, citacoes, acesso aberto e ODS.

O que ele NAO faz de proposito:
  - nao inventa publicacao. So enriquece o que ja esta cadastrado.
    Descobrir producao nova e outro coletor (por ORCID dos beneficiarios).
  - nao mexe em status, tema, projeto_*, ods curado, validado_* nem
    contestado_* — sao curadoria humana. Ver CAMPOS_GERIDOS.
  - nao decide cita_capes. Ele traz `grants` e `funding_details` como insumo;
    a classificacao fica com producao_cita_capes.py.

Uso:
    python producao_openalex.py --dry-run
    python producao_openalex.py --limite 20
    python producao_openalex.py --forcar          # reprocessa tudo
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor, http_json, norm_doi  # noqa: E402

API = 'https://api.openalex.org/works/doi:'

# So estes campos sao escritos. Qualquer outro fica como esta.
CAMPOS_GERIDOS = [
    'titulo', 'periodico', 'volume', 'issue', 'page_start', 'page_end',
    'data', 'doi', 'issn', 'language', 'document_type', 'cited_by',
    'open_access', 'link', 'autores', 'affiliations', 'publisher',
    'abstract', 'index_keywords', 'referencias_qtd', 'openalex_id',
    'ror_ids', 'grants_brutos', 'coautoria',
]

# type do OpenAlex -> tipo do modulo
TIPO = {
    'article': 'artigo', 'review': 'artigo', 'letter': 'artigo',
    'editorial': 'artigo', 'erratum': 'artigo', 'paratext': 'artigo',
    'book-chapter': 'capitulo', 'book': 'livro', 'monograph': 'livro',
    'proceedings-article': 'anais', 'proceedings': 'anais',
    'dataset': 'tecnica', 'report': 'tecnica', 'standard': 'tecnica',
}


def _abstract(inv):
    """OpenAlex entrega o resumo como indice invertido; remonta o texto."""
    if not isinstance(inv, dict) or not inv:
        return ''
    pos = {}
    for palavra, idxs in inv.items():
        for i in idxs:
            pos[i] = palavra
    return ' '.join(pos[i] for i in sorted(pos))[:6000]


def _autores(w):
    out, rors, paises = [], set(), set()
    for a in (w.get('authorships') or []):
        autor = a.get('author') or {}
        insts = a.get('institutions') or []
        siglas = []
        for i in insts:
            if i.get('ror'):
                rors.add(i['ror'])
            if i.get('country_code'):
                paises.add(i['country_code'])
            if i.get('display_name'):
                siglas.append(i['display_name'])
        out.append({
            'nome': autor.get('display_name') or '',
            'orcid': (autor.get('orcid') or '').replace('https://orcid.org/', ''),
            'ies': '; '.join(siglas[:3]),
            'pais': ', '.join(sorted({i.get('country_code') or '' for i in insts if i.get('country_code')})),
            'beneficiario': False,   # so a rede sabe; nunca sobrescrito aqui
        })
    return out, sorted(rors), paises


def _coautoria(paises, n_autores):
    """internacional se ha afiliacao fora do Brasil; senao nacional/individual."""
    if not paises:
        return ''
    if any(p != 'BR' for p in paises):
        return 'internacional'
    return 'nacional' if n_autores > 1 else 'individual'


def main():
    c = Coletor('producao_openalex',
                'Enriquece publicacoes com metadados do OpenAlex (busca por DOI)')

    for doc in c.docs('producao_cientifica'):
        d = doc.to_dict() or {}
        doi = norm_doi(d.get('doi'))
        if not doi:
            continue
        if d.get('openalex_id') and not c.forcar:
            c.inalterados += 1
            continue

        try:
            w = http_json(API + doi)
        except RuntimeError as e:
            c.erro(f'{doi}: {e}')
            continue
        if not w:
            c.aviso(f'sem registro no OpenAlex: {doi}')
            continue

        autores, rors, paises = _autores(w)
        loc = (w.get('primary_location') or {})
        fonte = (loc.get('source') or {})
        bib = (w.get('biblio') or {})
        oa = (w.get('open_access') or {})

        dados = {
            'titulo': w.get('title') or w.get('display_name') or '',
            'periodico': fonte.get('display_name') or '',
            'issn': (fonte.get('issn_l') or (fonte.get('issn') or [''])[0] or ''),
            'publisher': fonte.get('host_organization_name') or '',
            'volume': bib.get('volume') or '',
            'issue': bib.get('issue') or '',
            'page_start': bib.get('first_page') or '',
            'page_end': bib.get('last_page') or '',
            'data': (w.get('publication_date') or str(w.get('publication_year') or ''))[:7],
            'language': w.get('language') or '',
            'document_type': w.get('type') or '',
            'cited_by': w.get('cited_by_count'),
            'open_access': ('Open Access — ' + (oa.get('oa_status') or '')) if oa.get('is_oa') else '',
            'link': (loc.get('landing_page_url') or w.get('doi') or ''),
            'autores': autores,
            'ror_ids': rors,
            'affiliations': '; '.join(
                sorted({i.get('display_name', '') for a in (w.get('authorships') or [])
                        for i in (a.get('institutions') or []) if i.get('display_name')})),
            'abstract': _abstract(w.get('abstract_inverted_index')),
            'index_keywords': [k.get('display_name') for k in (w.get('keywords') or [])
                               if k.get('display_name')][:25],
            'referencias_qtd': len(w.get('referenced_works') or []),
            'openalex_id': (w.get('id') or '').replace('https://openalex.org/', ''),
            'grants_brutos': [g.get('funder_display_name') for g in (w.get('grants') or [])
                              if g.get('funder_display_name')],
            'coautoria': _coautoria(paises, len(autores)),
        }

        # `tipo` so e preenchido se ainda nao houver — a rede pode ter
        # classificado diferente do OpenAlex e essa decisao vale mais.
        if not d.get('tipo') and w.get('type') in TIPO:
            dados['tipo'] = TIPO[w['type']]

        mudou = c.gravar(doc.reference, dados,
                         campos_geridos=CAMPOS_GERIDOS + ['tipo'], atual=d)
        marca = '+' if mudou else '='
        print(f'  {marca} {doi[:44]:<44} {(dados["titulo"] or "")[:46]}')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
