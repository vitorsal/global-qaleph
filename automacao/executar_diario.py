# -*- coding: utf-8 -*-
"""
executar_diario.py — orquestrador dos coletores do CAPES Global.

Ponto de entrada do agendador. Roda os coletores na ordem certa, para cada
rede ativa, e grava um resumo em `cgt_coletores/_execucao`.

Ordem importa: um coletor que depende do que outro escreveu vem depois. As
dependencias estao declaradas em COLETORES e sao respeitadas pela ordem da
lista, nao por magica.

Isolamento: cada coletor roda em subprocesso. Um que quebre nao derruba os
outros nem o agendador — o resumo registra a falha e o dia seguinte tenta de
novo.

Uso:
    python executar_diario.py                # todas as redes ativas
    python executar_diario.py --dry-run
    python executar_diario.py --rede gaia
    python executar_diario.py --so producao_openalex,cambio_ptax
    python executar_diario.py --listar

Agendador do Windows (diario as 5h):
    schtasks /Create /TN "CAPES Global - coletores" /SC DAILY /ST 05:00 ^
      /TR "\"C:\\Users\\EPG-UFG\\Documents\\projeto-UFG\\automacao\\capes-global\\executar_diario.bat\""
"""

import argparse
import os
import subprocess
import sys
import time
from datetime import datetime, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from _lib import contexto  # noqa: E402

# (script, frequencia, depende_de)
#   diario   roda todo dia
#   semanal  roda so as segundas (dado que muda devagar)
#   manual   nunca roda sozinho — precisa de configuracao ou supervisao
COLETORES = [
    ('cambio_ptax.py',            'diario',  None,
     'Cotacao PTAX das moedas de bolsa'),
    ('producao_openalex.py',      'diario',  None,
     'Metadados de publicacao pelo OpenAlex'),
    ('producao_acesso_aberto.py', 'diario',  'producao_openalex.py',
     'Acesso aberto (Unpaywall + DOAJ) — usa o ISSN que o OpenAlex trouxe'),
    ('beneficiarios_orcid.py',    'semanal', None,
     'Valida ORCID iD e traz afiliacao'),
    ('comunicacao_link.py',       'semanal', None,
     'Enriquece peca de comunicacao pelo link'),
    ('instituicoes_ror.py',       'semanal', None,
     'Normaliza instituicao parceira pelo ROR'),
    ('ppgs_traducao.py',          'semanal', 'ppgs_sucupira.py',
     'Verifica traducao das paginas de PPG'),
    ('ppgs_urls.py',              'semanal', 'ppgs_sucupira.py',
     'Descobre URL de pagina de PPG pela receita do dominio'),
    ('ppgs_sucupira.py',          'manual',  None,
     'Carga dos PPGs (precisa de CGT_URL_CURSOS_CAPES no .env)'),
]


def roda(script, rede, dry, timeout=1800):
    cmd = [sys.executable, os.path.join(AQUI, script), '--rede', rede]
    # ppgs_urls precisa de uma acao; no ciclo automatico e sempre a descoberta
    # (exportar/importar sao operacoes de onboarding, feitas a mao).
    if script == 'ppgs_urls.py':
        cmd.append('--descobrir')
    if dry:
        cmd.append('--dry-run')
    t0 = time.time()
    try:
        p = subprocess.run(cmd, capture_output=True, text=True,
                           timeout=timeout, encoding='utf-8', errors='replace')
        return {
            'script': script, 'rede': rede, 'ok': p.returncode == 0,
            'codigo': p.returncode, 'duracao_s': round(time.time() - t0, 1),
            'saida': (p.stdout or '')[-2500:], 'erro': (p.stderr or '')[-1500:],
        }
    except subprocess.TimeoutExpired:
        return {'script': script, 'rede': rede, 'ok': False, 'codigo': -1,
                'duracao_s': round(time.time() - t0, 1),
                'saida': '', 'erro': f'timeout apos {timeout}s'}


def main():
    p = argparse.ArgumentParser(description='Orquestrador dos coletores CAPES Global')
    p.add_argument('--rede', help='processa so esta rede')
    p.add_argument('--dry-run', action='store_true')
    p.add_argument('--so', help='lista de scripts separados por virgula')
    p.add_argument('--incluir-manual', action='store_true',
                   help='roda tambem os marcados como manual')
    p.add_argument('--listar', action='store_true')
    args = p.parse_args()

    if args.listar:
        print(f'\n{"script":<30} {"freq":<9} {"depende de":<26} descricao')
        print('-' * 108)
        for s, f, dep, d in COLETORES:
            print(f'{s:<30} {f:<9} {(dep or "—"):<26} {d}')
        print()
        return 0

    hoje_segunda = datetime.now().weekday() == 0
    escolhidos = []
    for s, f, dep, d in COLETORES:
        if args.so:
            if s in [x.strip() for x in args.so.split(',')]:
                escolhidos.append((s, f, dep, d))
            continue
        if f == 'diario' or (f == 'semanal' and hoje_segunda):
            escolhidos.append((s, f, dep, d))
        elif f == 'manual' and args.incluir_manual:
            escolhidos.append((s, f, dep, d))

    redes = [args.rede] if args.rede else contexto.redes_ativas()

    print(f'\n{"=" * 74}')
    print(f'CAPES Global — coletores   {datetime.now():%d/%m/%Y %H:%M}')
    print(f'redes: {", ".join(redes)}   ·   layout: {contexto.LAYOUT}'
          f'{"   ·   DRY-RUN" if args.dry_run else ""}')
    print(f'{len(escolhidos)} coletor(es): {", ".join(s for s, _, _, _ in escolhidos)}')
    print('=' * 74)

    resultados = []
    for rede in redes:
        for script, freq, dep, desc in escolhidos:
            # Se a dependencia falhou nesta rede, nao adianta rodar.
            if dep and any(r['script'] == dep and r['rede'] == rede and not r['ok']
                           for r in resultados):
                print(f'\n> {script} [{rede}] PULADO — {dep} falhou')
                resultados.append({'script': script, 'rede': rede, 'ok': False,
                                   'codigo': -2, 'duracao_s': 0, 'saida': '',
                                   'erro': f'pulado: dependencia {dep} falhou'})
                continue

            print(f'\n> {script} [{rede}]', flush=True)
            r = roda(script, rede, args.dry_run)
            resultados.append(r)
            ultimas = [l for l in (r['saida'] or '').strip().split('\n') if l.strip()][-3:]
            for l in ultimas:
                print(f'    {l}')
            if not r['ok']:
                print(f'    [FALHOU codigo={r["codigo"]}] {(r["erro"] or "")[:220]}')

    ok = sum(1 for r in resultados if r['ok'])
    print(f'\n{"=" * 74}')
    print(f'{ok}/{len(resultados)} execucao(oes) ok  ·  '
          f'{sum(r["duracao_s"] for r in resultados):.0f}s no total')
    for r in resultados:
        print(f'  {"ok  " if r["ok"] else "FALHA"} {r["script"]:<30} '
              f'[{r["rede"]}] {r["duracao_s"]:>6.1f}s')

    if not args.dry_run:
        try:
            contexto.col('coletores').document('_execucao').set({
                'quando': datetime.now(timezone.utc).isoformat(timespec='seconds'),
                'redes': redes,
                'total': len(resultados),
                'ok': ok,
                'falhas': [{'script': r['script'], 'rede': r['rede'],
                            'erro': (r['erro'] or '')[:400]}
                           for r in resultados if not r['ok']],
            }, merge=True)
        except Exception as e:
            print(f'  [!] nao consegui gravar o resumo: {e}')

    return 0 if ok == len(resultados) else 1


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except (AttributeError, OSError):
        pass
    sys.exit(main())
