# -*- coding: utf-8 -*-
"""
importar_execucao.py — carga inicial da execucao financeira da planilha Google
para redes/{rede}/orcamento e redes/{rede}/despesas.

CONTEXTO
A planilha CAPES Global (aba "Execucao") foi, ate agora, a fonte da verdade do
dinheiro: previsto / empenhado / pago / prestado por IES, tema, rubrica e ano.
O sistema assume esse papel. Este script e a virada de chave — carrega o
historico para dentro do Firestore e para de importar dali em diante.

O QUE ELE NAO FAZ, DE PROPOSITO
  * nao escreve `executado`. O executado passa a ser calculado pelo gatilho
    onDespesaEscrita a partir dos lancamentos. Se a carga gravasse o numero da
    planilha nesse campo, o "executado digitado" voltaria pela porta dos fundos
    — so que agora com cara de dado do sistema.
  * nao toca em `automacao/tarefas/capes_global_sync.py`. Aquela tarefa alimenta
    a colecao `capes_global` na raiz, que a pagina /gaia em producao le, e
    continua ligada. Este script IMPORTA dela o mapa de colunas e o parser, para
    que exista um lugar so onde o layout da planilha esta descrito.
  * nao sobrescreve lancamento real. Despesa com `origem='callable'` (registrada
    por alguem no sistema) e pulada, mesmo com --forcar.

O QUE ELE CRIA
  orcamento  uma linha por (exercicio, fonte, nivel, rubrica, escopo, nome),
             com `aprovado` = previsto e `valor_empenhado` = empenhado. Os
             numeros de pago/prestado da planilha vao para `conferencia`, que
             existe para a conciliacao poder apontar a divergencia entre o que
             o sistema calcula e o que a planilha dizia.
  despesas   um lancamento de carga por linha com valor pago > 0, marcado
             `origem='planilha'` e `analise.status='pendente'`. Ele preserva o
             total historico sem fingir que e um lancamento com comprovante:
             favorecido, data e documento reais nao existem na planilha, e cada
             um deles vira uma pendencia explicita no registro.

ID ESTAVEL
`chave_orcamento` e `id_despesa` reproduzem, caractere a caractere, as funcoes
de mesmo nome em functions/src/execucaoFinanceira.ts. Reimportar atualiza; nao
duplica. Mudar uma sem a outra faz a carga criar linhas paralelas as do sistema.

USO
    python automacao/capes-global/importar_execucao.py                  # dry-run
    python automacao/capes-global/importar_execucao.py --gravar
    python automacao/capes-global/importar_execucao.py --rede gaia --gravar
    python automacao/capes-global/importar_execucao.py --csv export.csv
    python automacao/capes-global/importar_execucao.py --so-orcamento --gravar

DRY-RUN E O PADRAO. Nada e escrito sem --gravar.
"""

import argparse
import csv
import importlib.util
import io
import os
import re
import sys
import unicodedata
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import contexto  # noqa: E402

RAIZ_AUTOMACAO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SYNC_PY = os.path.join(RAIZ_AUTOMACAO, 'tarefas', 'capes_global_sync.py')

ABA_PADRAO = 'Execução'


# ══════════════════════════════════════════════════════════════════════════
# Ids estaveis — espelho de src/execucaoFinanceira.ts
# ══════════════════════════════════════════════════════════════════════════

def slug(s):
    t = unicodedata.normalize('NFD', str(s if s is not None else ''))
    t = re.sub(r'[̀-ͯ]', '', t)
    t = t.lower()
    t = re.sub(r'[^a-z0-9]+', '-', t)
    t = t.strip('-')
    return t[:40]


def chave_orcamento(exercicio, fonte, nivel, rubrica, escopo, nome, ies=None):
    """Id da linha orcamentaria. O exercicio vem primeiro e cru: o prefixo do
    id e o ano, e e por ele que a proibicao de remanejar entre exercicios e
    conferida no `corrigirLancamento`.

    `ies` e o setimo segmento, e entra so quando acrescenta informacao — o
    mesmo criterio, na mesma ordem, que a funcao de mesmo nome no TypeScript.

    ESTE IMPORTADOR NAO A PASSA, e e de proposito. A carga sempre gravou o
    cruzamento tema x IES em `ies_tema`, fora da chave; passar a sigla agora
    mudaria o id de toda linha ja importada, e a proxima carga criaria a
    duplicata ao lado da original em vez de atualiza-la. O parametro existe
    para que as duas funcoes continuem sendo A MESMA funcao — quem grava com
    IES na chave e a tela de Configuracoes, que cadastra linhas novas."""
    partes = [
        str(exercicio), slug(fonte), slug(nivel), slug(rubrica), slug(escopo), slug(nome),
    ]
    s_ies = slug(ies) if ies else ''
    if s_ies and s_ies != slug(nome):
        partes.append(s_ies)
    return '__'.join(partes)


def id_despesa(numero_comprovante, documento_favorecido, sequencia=None):
    base = '%s__%s' % (
        slug(numero_comprovante) or 'sem-comprovante',
        slug(documento_favorecido) or 'sem-doc',
    )
    return '%s__%s' % (base, slug(sequencia)) if sequencia else base


# ══════════════════════════════════════════════════════════════════════════
# Vocabulario: planilha -> schema
# ══════════════════════════════════════════════════════════════════════════

# A planilha escreve rubrica em portugues corrido. Mapeamos para os quatro
# valores do SCHEMA. Rubrica desconhecida NAO cai num balde padrao: a linha e
# pulada com aviso. Classificar dinheiro errado e pior do que nao importa-lo —
# o erro fica invisivel e vai aparecer na prestacao de contas.
MAPA_RUBRICA = {
    'missoes': 'missoes_trabalho',
    'missoes de trabalho': 'missoes_trabalho',
    'missao de trabalho': 'missoes_trabalho',
    'missoes internacionais': 'missoes_trabalho',
    'acoes institucionais': 'acoes_institucionais',
    'acoes': 'acoes_institucionais',
    'manutencao': 'manutencao_projetos',
    'manutencao de projetos': 'manutencao_projetos',
    'manutencao dos projetos': 'manutencao_projetos',
    'manutencao de projeto': 'manutencao_projetos',
    'bolsas': 'bolsas',
    'bolsa': 'bolsas',
}

NATUREZA_POR_RUBRICA = {
    'bolsas': 'bolsas',
    'missoes_trabalho': 'missoes',
    'manutencao_projetos': 'custeio',
    'acoes_institucionais': 'custeio',
}


def normalizar_rubrica(bruta):
    chave = slug(bruta).replace('-', ' ')
    return MAPA_RUBRICA.get(chave)


# Campos que ESTE importador gerencia. Fora desta lista, nada e tocado num
# documento que ja existe — e o mesmo contrato do CAMPOS_GERIDOS dos coletores.
CAMPOS_GERIDOS_ORCAMENTO = [
    'exercicio', 'fonte', 'nivel', 'rubrica', 'escopo', 'nome', 'ies_tema',
    'natureza_despesa', 'aprovado', 'valor_empenhado', 'descricao', 'programa',
    'conferencia', 'origem', 'importado_em',
]
# `aprovado` e `valor_empenhado` sao numeros que um humano pode ter corrigido no
# sistema depois da carga; sem --forcar, a reimportacao nao os reescreve.
CAMPOS_CURADOS_ORCAMENTO = ['aprovado', 'valor_empenhado', 'natureza_despesa']


# ══════════════════════════════════════════════════════════════════════════
# Fonte de dados
# ══════════════════════════════════════════════════════════════════════════

def carregar_sync():
    """
    Carrega `tarefas/capes_global_sync.py` como modulo, SEM alterar o arquivo.

    E dele que vem EXECUCAO_COLS, _parse_execucao, _limpar_moeda e o PLANILHA_ID.
    O layout da aba fica descrito num lugar so: se a planilha mudar de coluna,
    quem ajusta e aquele dicionario, e esta carga acompanha de graca.
    """
    if RAIZ_AUTOMACAO not in sys.path:
        sys.path.insert(0, RAIZ_AUTOMACAO)
    if not os.path.exists(SYNC_PY):
        raise RuntimeError('nao encontrei %s' % SYNC_PY)
    spec = importlib.util.spec_from_file_location('capes_global_sync_ro', SYNC_PY)
    modulo = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(modulo)
    except ImportError as e:
        raise RuntimeError(
            'capes_global_sync.py nao carregou (%s). Ele depende de gspread e de '
            'automacao/config.py — as mesmas dependencias das tarefas diarias.' % e
        )
    return modulo


def linhas_da_planilha(sync, planilha_id, aba):
    from lib.sheets_helper import conectar_sheets
    cliente = conectar_sheets()
    planilha = cliente.open_by_key(planilha_id)
    rows = sync._abrir_aba(planilha, aba)
    if rows is None:
        raise RuntimeError('aba "%s" nao encontrada na planilha %s' % (aba, planilha_id))
    return rows


def linhas_do_csv(caminho):
    """CSV com o mesmo layout de colunas da aba (export direto do Sheets)."""
    with io.open(caminho, encoding='utf-8-sig', newline='') as fh:
        amostra = fh.read(4096)
        fh.seek(0)
        try:
            dialeto = csv.Sniffer().sniff(amostra, delimiters=',;\t')
        except csv.Error:
            dialeto = csv.excel
        return [linha for linha in csv.reader(fh, dialeto)]


# ══════════════════════════════════════════════════════════════════════════
# Conversao
# ══════════════════════════════════════════════════════════════════════════

def montar_orcamento(reg, fonte, agora):
    """
    Uma linha da planilha vira UMA linha orcamentaria de escopo 'tema'.

    A planilha tem IES e tema na mesma linha; o SCHEMA obriga escopo a escolher
    um dos dois. Gravar as duas linhas dobraria o total. Entao a linha e do
    tema e a IES vai em `ies_tema` — o recorte por IES continua apuravel por
    agregacao, o total nao e contado duas vezes.
    """
    rubrica = normalizar_rubrica(reg['rubrica'])
    if not rubrica:
        return None, 'rubrica desconhecida: "%s"' % reg['rubrica']
    if not reg['ano']:
        return None, 'sem ano (exercicio e obrigatorio; remanejamento entre exercicios e vedado)'

    tema = (reg['tema'] or '').strip()
    ies = (reg['ies'] or '').strip()
    if tema:
        escopo, nome, nivel = 'tema', tema, 'tema'
    elif ies:
        escopo, nome, nivel = 'ies', ies, 'comite_gestor'
    else:
        return None, 'sem tema e sem IES — nao da para classificar a linha'

    doc_id = chave_orcamento(reg['ano'], fonte, nivel, rubrica, escopo, nome)
    dados = {
        'exercicio': reg['ano'],
        'fonte': fonte,
        'nivel': nivel,
        'rubrica': rubrica,
        'escopo': escopo,
        'nome': nome,
        'ies_tema': ies or None,
        'natureza_despesa': NATUREZA_POR_RUBRICA.get(rubrica),
        'aprovado': reg['valor_previsto'],
        'valor_empenhado': reg['valor_empenhado'],
        'descricao': reg['descricao'] or None,
        'programa': reg['programa'] or None,
        # Numeros da planilha guardados para CONFERIR, nunca para exibir. O
        # que a tela mostra e o executado calculado; a diferenca entre os dois
        # e a fila de conciliacao.
        'conferencia': {
            'origem': 'planilha_execucao',
            'valor_pago': reg['valor_pago'],
            'valor_prestado': reg['valor_prestado'],
            'saldo': reg['saldo'],
            'gap': reg['gap'],
            'status': reg['status'] or None,
            'observacoes': reg['observacoes'] or None,
            'id_planilha': reg['id'],
        },
        'origem': 'planilha',
        'importado_em': agora,
    }
    return (doc_id, dados), None


def montar_despesa(reg, orcamento_id, fonte, agora):
    """
    O valor pago da linha vira UM lancamento de carga.

    Nao e um lancamento de verdade e o registro nao finge que e: sem
    comprovante, sem favorecido e com data estimada no fim do exercicio. As
    tres ausencias entram em `pendencias` para aparecerem na fila, e
    `analise.status='pendente'` impede que a prestacao seja fechada em cima
    delas. O que ele preserva e o TOTAL historico — que e o que a carga
    inicial precisa entregar.
    """
    valor = reg['valor_pago']
    if not valor or valor <= 0:
        return None

    numero = 'planilha-%s' % (reg['id'] or slug(orcamento_id))
    doc_id = id_despesa(numero, 'carga-inicial')
    return doc_id, {
        'orcamento_id': orcamento_id,
        'repasse_id': None,
        'exercicio': reg['ano'],
        'fonte': fonte,
        'valor': valor,
        # Ultimo dia do exercicio: a planilha nao guarda a data do gasto e
        # inventar uma data no meio do ano seria pior — esta ao menos cai no
        # exercicio certo, que e o recorte que o edital cobra.
        'data_despesa': '%d-12-31' % reg['ano'],
        'data_despesa_estimada': True,
        'tipo_despesa': 'custeio',
        'subtipo_despesa': None,
        'natureza_despesa': None,
        'forma_pagamento': None,
        'numero_comprovante': numero,
        'favorecido': None,
        'favorecido_documento': None,
        'descricao': reg['descricao'] or 'Carga inicial da planilha de execucao',
        'comprovante_despesa': None,
        'cancelada': False,
        'estoura_saldo': False,
        'exercicio_divergente': False,
        'analise': {
            'status': 'pendente',
            'justificativa_rejeicao': None,
            'lancamento_origem_id': None,
        },
        'pendencias': [
            'carga_inicial: sem comprovante_despesa',
            'carga_inicial: sem favorecido',
            'carga_inicial: data_despesa estimada no fim do exercicio',
        ],
        'conferencia': {
            'id_planilha': reg['id'],
            'valor_prestado': reg['valor_prestado'],
            'status': reg['status'] or None,
        },
        'origem': 'planilha',
        'importado_em': agora,
    }


# ══════════════════════════════════════════════════════════════════════════
# Gravacao
# ══════════════════════════════════════════════════════════════════════════

def gravar(ref, dados, geridos, curados, forcar, dry):
    """
    Escrita idempotente: so os campos geridos, so o que mudou, e nunca por cima
    de curadoria humana sem --forcar. Devolve 'criado' | 'atualizado' | 'igual'.
    """
    snap = ref.get()
    atual = (snap.to_dict() or {}) if snap.exists else {}

    patch = {k: v for k, v in dados.items() if k in geridos}
    if snap.exists and not forcar:
        for campo in curados:
            if campo in atual and atual.get(campo) not in (None, ''):
                patch.pop(campo, None)

    mudou = {k: v for k, v in patch.items() if atual.get(k) != v}
    mudou.pop('importado_em', None)
    if not mudou:
        return 'igual'
    mudou['importado_em'] = dados.get('importado_em')

    if not dry:
        ref.set(mudou, merge=True)
    return 'atualizado' if snap.exists else 'criado'


def main():
    ap = argparse.ArgumentParser(
        description='Carga inicial da execucao financeira (planilha -> redes/{rede})')
    ap.add_argument('--rede', help='rede alvo (default: CGT_REDE do .env)')
    ap.add_argument('--gravar', action='store_true',
                    help='efetiva a escrita. SEM esta flag o script e dry-run.')
    ap.add_argument('--dry-run', action='store_true',
                    help='explicito; e o comportamento padrao de qualquer jeito')
    ap.add_argument('--forcar', action='store_true',
                    help='sobrescreve tambem valores que ja foram corrigidos no sistema')
    ap.add_argument('--csv', help='CSV com o layout da aba, em vez de ler o Google Sheets')
    ap.add_argument('--planilha-id', help='id da planilha (default: o de capes_global_sync)')
    ap.add_argument('--aba', default=ABA_PADRAO, help='nome da aba (default: "%s")' % ABA_PADRAO)
    ap.add_argument('--fonte', default='capes',
                    help="fonte do recurso das linhas importadas (default: capes)")
    ap.add_argument('--so-orcamento', action='store_true',
                    help='importa as linhas orcamentarias e nao cria despesas de carga')
    ap.add_argument('--limite', type=int, help='processa no maximo N linhas')
    args = ap.parse_args()

    dry = not args.gravar
    rede = contexto.definir_rede(args.rede)
    agora = datetime.now(timezone.utc).isoformat(timespec='seconds')

    sync = carregar_sync()
    planilha_id = args.planilha_id or sync.PLANILHA_ID

    print('\n' + '=' * 70)
    print('importar_execucao  ·  rede=%s  ·  layout=%s%s'
          % (rede, contexto.LAYOUT, '  ·  DRY-RUN' if dry else ''))
    print('destino: %s  e  %s' % (contexto.caminho('orcamento', rede),
                                  contexto.caminho('despesas', rede)))
    print('fonte:   %s' % (args.csv if args.csv else 'Sheets %s / aba "%s"' % (planilha_id, args.aba)))
    print('=' * 70)

    rows = linhas_do_csv(args.csv) if args.csv else linhas_da_planilha(sync, planilha_id, args.aba)
    registros = sync._parse_execucao(rows)['registros']
    if not registros:
        print('[ERRO] nenhuma linha reconhecida na aba de execucao')
        return 1
    if args.limite:
        registros = registros[:args.limite]
    print('%d linha(s) lida(s)\n' % len(registros))

    col_orc = contexto.col('orcamento', rede)
    col_desp = contexto.col('despesas', rede)

    contas = {'criado': 0, 'atualizado': 0, 'igual': 0}
    desp_contas = {'criado': 0, 'atualizado': 0, 'igual': 0, 'pulado': 0}
    avisos = []
    total_previsto = total_pago = 0.0
    linhas_tocadas = set()

    for reg in registros:
        montado, erro = montar_orcamento(reg, args.fonte, agora)
        if erro:
            avisos.append('linha %s: %s' % (reg['id'] or '?', erro))
            continue
        doc_id, dados = montado

        acao = gravar(col_orc.document(doc_id), dados,
                      CAMPOS_GERIDOS_ORCAMENTO, CAMPOS_CURADOS_ORCAMENTO,
                      args.forcar, dry)
        contas[acao] += 1
        linhas_tocadas.add(doc_id)
        total_previsto += dados['aprovado'] or 0
        print('  orc  %-8s %-58s previsto=%12.2f' % (acao, doc_id[:58], dados['aprovado'] or 0))

        if args.so_orcamento:
            continue

        despesa = montar_despesa(reg, doc_id, args.fonte, agora)
        if not despesa:
            continue
        d_id, d_dados = despesa
        ref = col_desp.document(d_id)
        atual = ref.get()
        # Lancamento real nunca e sobrescrito por carga — nem com --forcar. A
        # planilha e historico; quem registrou no sistema tem comprovante.
        if atual.exists and (atual.to_dict() or {}).get('origem') == 'callable':
            desp_contas['pulado'] += 1
            avisos.append('despesa %s ja existe como lancamento real; carga ignorada' % d_id)
            continue
        acao_d = gravar(ref, d_dados, list(d_dados.keys()), [], args.forcar, dry)
        desp_contas[acao_d] += 1
        total_pago += d_dados['valor']
        print('  desp %-8s %-58s pago=%12.2f' % (acao_d, d_id[:58], d_dados['valor']))

    print('\n' + '-' * 70)
    print('orcamento: %d criado(s) · %d atualizado(s) · %d sem mudanca'
          % (contas['criado'], contas['atualizado'], contas['igual']))
    print('despesas:  %d criada(s) · %d atualizada(s) · %d sem mudanca · %d pulada(s)'
          % (desp_contas['criado'], desp_contas['atualizado'],
             desp_contas['igual'], desp_contas['pulado']))
    print('linhas orcamentarias distintas: %d' % len(linhas_tocadas))
    print('previsto importado: R$ %.2f   ·   pago importado: R$ %.2f' % (total_previsto, total_pago))
    if avisos:
        print('\navisos (%d):' % len(avisos))
        for a in avisos[:40]:
            print('  [!] %s' % a)
        if len(avisos) > 40:
            print('  ... e mais %d' % (len(avisos) - 40))
    if dry:
        print('\n[dry-run] nada foi gravado. Repita com --gravar.')
    else:
        print('\nO campo `executado` de cada linha NAO foi escrito aqui: o gatilho')
        print('onDespesaEscrita recalcula a partir das despesas gravadas agora.')
        print('Cada despesa dispara um recalculo da sua linha; com muitas linhas')
        print('na mesma rubrica/exercicio a propagacao leva alguns segundos.')
        print('Confira depois comparando `executado` com `conferencia.valor_pago`.')

    # Sai 1 so quando nada foi reconhecido: aviso de rubrica desconhecida e
    # informacao para o operador, nao falha da carga.
    processadas = contas['criado'] + contas['atualizado'] + contas['igual']
    return 0 if processadas else 1


if __name__ == '__main__':
    sys.exit(main())
