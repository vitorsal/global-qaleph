# -*- coding: utf-8 -*-
"""
beneficiarios_orcid.py — valida o ORCID iD e traz vinculo e titulacao.

Usa a API publica do ORCID (v3, sem credencial para leitura de registro
publico). Faz duas coisas:

  1. valida o `orcid_id` cadastrado — digito verificador e existencia
  2. traz o que o proprio pesquisador publicou: nome, afiliacao atual,
     titulacao de doutorado

Nao sobrescreve nome nem IES: se divergir do cadastro, grava em
`orcid_divergencias` para alguem olhar. Nome de pessoa e o campo em que a
maquina tem menos autoridade que o humano.

Uso:
    python beneficiarios_orcid.py --dry-run
"""

import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor, http_json  # noqa: E402

API = 'https://pub.orcid.org/v3.0/'
CAMPOS_GERIDOS = ['orcid_valido', 'orcid_nome', 'orcid_afiliacao_atual',
                  'orcid_divergencias', 'data_titulacao_doutorado']


def digito_ok(orcid):
    """ORCID tem digito verificador MOD 11-2. Valida sem chamar a API."""
    s = re.sub(r'[^0-9X]', '', (orcid or '').upper())
    if len(s) != 16:
        return False
    total = 0
    for ch in s[:15]:
        total = (total + int(ch)) * 2
    resto = total % 11
    esperado = (12 - resto) % 11
    return s[15] == ('X' if esperado == 10 else str(esperado))


def _texto(v):
    return (v or {}).get('value') if isinstance(v, dict) else None


def main():
    c = Coletor('beneficiarios_orcid',
                'Valida ORCID iD e traz afiliacao e titulacao declaradas')

    for doc in c.docs('beneficiarios'):
        d = doc.to_dict() or {}
        orcid = (d.get('orcid_id') or '').strip()
        if not orcid:
            continue
        if d.get('orcid_valido') is not None and not c.forcar:
            c.inalterados += 1
            continue

        if not digito_ok(orcid):
            c.aviso(f'ORCID invalido (digito verificador): {orcid} — {d.get("nome","")[:30]}')
            c.gravar(doc.reference, {'orcid_valido': False}, CAMPOS_GERIDOS, atual=d)
            continue

        try:
            r = http_json(API + orcid + '/record', pausa=0.4)
        except RuntimeError as e:
            c.erro(f'{orcid}: {e}')
            continue
        if not r:
            c.aviso(f'ORCID nao encontrado: {orcid}')
            c.gravar(doc.reference, {'orcid_valido': False}, CAMPOS_GERIDOS, atual=d)
            continue

        pessoa = (r.get('person') or {})
        nome_obj = (pessoa.get('name') or {})
        nome = ' '.join(filter(None, [_texto(nome_obj.get('given-names')),
                                      _texto(nome_obj.get('family-name'))])).strip()

        # Afiliacao mais recente
        atv = (r.get('activities-summary') or {})
        afil = ''
        empregos = ((atv.get('employments') or {}).get('affiliation-group') or [])
        if empregos:
            resumos = (empregos[0].get('summaries') or [])
            if resumos:
                es = resumos[0].get('employment-summary') or {}
                afil = ((es.get('organization') or {}).get('name')) or ''

        # Doutorado declarado
        titulacao = ''
        for g in ((atv.get('educations') or {}).get('affiliation-group') or []):
            for s in (g.get('summaries') or []):
                ed = s.get('education-summary') or {}
                papel = (ed.get('role-title') or '').lower()
                if 'phd' in papel or 'doutor' in papel or 'ph.d' in papel:
                    fim = ed.get('end-date') or {}
                    ano = ((fim.get('year') or {}).get('value'))
                    if ano:
                        titulacao = str(ano)
                    break

        dados = {'orcid_valido': True, 'orcid_nome': nome, 'orcid_afiliacao_atual': afil}

        # Titulacao so preenche se estiver vazia — data cadastrada vale mais.
        if titulacao and not d.get('data_titulacao_doutorado'):
            dados['data_titulacao_doutorado'] = titulacao

        # Divergencia e sinalizada, nunca corrigida automaticamente.
        div = []
        cad = (d.get('nome') or '').strip().lower()
        if nome and cad and nome.lower() not in cad and cad not in nome.lower():
            div.append(f'nome: cadastro="{d.get("nome")}" orcid="{nome}"')
        if div:
            dados['orcid_divergencias'] = div

        c.gravar(doc.reference, dados, CAMPOS_GERIDOS, atual=d)
        print(f'  ok {orcid}  {nome[:32]:<32} {afil[:34]}')

    return c.encerrar()


if __name__ == '__main__':
    sys.exit(main())
