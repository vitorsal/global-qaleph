# -*- coding: utf-8 -*-
"""
atualizar.py: aplica a gaia-proposta.json os dados atualizados que a PRPG
mandou em outubro de 2026 (as duas planilhas de orcamento e de adequacao de
bolsas), SEM voltar ao PDF. Tres mudancas:

  1. EXERCICIOS como na plataforma da CAPES: 2027 a 2030, e nao 2026 a 2029
     como no PDF. Nas linhas de TEMA o primeiro ano do PDF (2026) vira o
     ultimo (2030) e 2027-2029 ficam onde estao; nas linhas do COMITE GESTOR
     (escopo ies) todos os anos andam um (2026->2027 ... 2029->2030). E'
     exatamente o que as abas 'Sistema' e 'Bolsas UFG Comite Gestor' das
     planilhas mostram: os totais nao mudam, so' o rotulo do ano. O id de
     `orcamento` leva o exercicio (chaveOrcamento), entao os documentos de
     2026 deixam de existir no arquivo e vao na lista `desativar` da
     colecao: a carga os marca `ativa: false` em vez de apagar, porque
     linha orcamentaria com execucao lancada nao se apaga (ver
     execucaoFinanceira.ts). Os de 2027-2029 sao atualizados por merge e os
     de 2030 nascem.

  2. COTAS DE BOLSA DOS TEMAS EM 2027 trocadas pelo quadro de
     dados/bolsas-2027-ajuste.json (planilha-bolsas-2027.py): 188 cotas por
     modalidade, destino e DURACAO, no lugar das 114 do PDF. Com duracoes
     diferentes na mesma modalidade, a chave natural ganha `duracao_meses`
     e o id tambem; as cotas que ficam (2028-2030 e Comite Gestor) ganham a
     duracao deduzida do valor por beneficiario (Anexos VI e VII). Todos os
     ids mudam, entao a colecao vai com `substituir: true`: a carga apaga
     o que esta na rede e nao esta no arquivo (cota planejada nao tem
     execucao pendurada nela).

  3. `publico/resumo` regenerado por montar.resumo_publico, com a fonte
     anotada.

Uso:
    python atualizar.py [gaia-proposta.json] [dados/bolsas-2027-ajuste.json]

Idempotente: o pacote guarda em `atualizacoes` o que ja' foi aplicado, e
aplicar duas vezes nao anda os anos de novo.
"""
import json
import os
import sys
from datetime import datetime, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import montar     # noqa: E402  (CHAVES, slug, resumo_publico)
import conferir   # noqa: E402  (chave_orcamento)

MARCA_ANOS = 'exercicios_2027_2030'
MARCA_BOLSAS = 'bolsas_2027_ajuste_ago2026'
ANOS = list(range(2027, 2031))

# Valor por beneficiario dos Anexos VI (exterior) e VII (Brasil) do Edital
# 13/2025, por modalidade, destino e meses: e' por ele que se deduz a duracao
# das cotas que vieram do PDF sem esse campo. Tolerancia de R$ 1,00 porque o
# PDF traz o valor unitario como subtotal / quantidade, arredondado.
ANEXOS = {
    ('doutorado_sanduiche', 'exterior'): {4: 60891.6, 5: 71896.9, 6: 82902.2, 7: 93907.5, 9: 115918.1},
    ('doutorado_sanduiche', 'brasil'): {6: 28250.0},
    ('capacitacao', 'exterior'): {0.5: 22669.6, 1: 27875.7, 2: 38881.0},
    ('prof_visitante_brasil', 'brasil'): {0.5: 14650.0, 1: 21650.0, 2: 36050.0, 3: 50450.0, 5: 79250.0, 6: 93650.0, 12: 185100.0},
    ('prof_visitante_senior', 'exterior'): {2: 58651.0, 3: 76246.3},
    ('pos_doutorado', 'brasil'): {6: 40850.0},
}


def duracao_de(modalidade, destino, valor_unitario):
    for meses, valor in (ANEXOS.get((modalidade, destino)) or {}).items():
        if abs(float(valor_unitario) - valor) <= 1.0:
            return meses
    return None


def rotulo_duracao(meses):
    if meses == 0.5:
        return '15d'
    if float(meses).is_integer():
        return f'{int(meses)}m'
    return str(meses).replace('.', '-') + 'm'


def id_cota(d):
    """`2027__tema__biodiversidade-e-sustentabilidade__doutorado-sanduiche__brasil__6m`:
    o id que a extracao ja' usava, mais a duracao no fim."""
    cg = d['alocacao_instancia'] == 'comite_gestor'
    alvo = d.get('ies') if cg else d.get('tema')
    return '__'.join([str(d['ano']), 'comite-gestor' if cg else montar.slug(d['alocacao_instancia']),
                      montar.slug(alvo), montar.slug(d['modalidade']), montar.slug(d['destino']),
                      rotulo_duracao(d['duracao_meses'])])


def novo_ano(ano, de_tema):
    ano = int(ano)
    if de_tema:
        return 2030 if ano == 2026 else ano
    return ano + 1


def main():
    caminho = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'gaia-proposta.json')
    dados = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, 'dados', 'bolsas-2027-ajuste.json')
    pac = json.load(open(caminho, encoding='utf-8'))
    ajuste = json.load(open(dados, encoding='utf-8'))
    feitas = list(pac.get('atualizacoes') or [])
    cols = {c['colecao']: c for c in pac['colecoes']}
    problemas = []

    # ── 1. exercicios ────────────────────────────────────────────────────
    orc = cols['orcamento']
    ids_antes = [d['id'] for d in orc['docs']]
    if MARCA_ANOS in feitas:
        print('exercicios: ja' + ' aplicados, nada a fazer')
    else:
        for d in orc['docs']:
            x = d['dados']
            x['exercicio'] = novo_ano(x['exercicio'], x.get('escopo') == 'tema')
            d['id'] = conferir.chave_orcamento(x)
        for d in cols['bolsas_cotas']['docs']:
            x = d['dados']
            x['ano'] = novo_ano(x['ano'], x.get('alocacao_instancia') == 'tema')
        feitas.append(MARCA_ANOS)
    ids_depois = {d['id'] for d in orc['docs']}
    desativar = sorted(set(orc.get('desativar') or []) | {i for i in ids_antes if i not in ids_depois})
    orc['desativar'] = desativar
    orc['observacao'] = ('Exercicios 2027-2030 como na plataforma da CAPES (atualizacao de 10/2026). '
                         f'{len(desativar)} linhas de 2026 saem de cena: a carga as marca ativa=false, nao apaga.')
    vistos = set()
    for d in orc['docs']:
        if d['id'] in vistos:
            problemas.append(f'orcamento: id repetido {d["id"]}')
        vistos.add(d['id'])
        if int(d['dados']['exercicio']) not in ANOS:
            problemas.append(f'orcamento: exercicio fora de 2027-2030 em {d["id"]}')

    # ── 2. cotas de bolsa ────────────────────────────────────────────────
    bc = cols['bolsas_cotas']
    if MARCA_BOLSAS in feitas:
        print('bolsas 2027: ja' + ' aplicadas, nada a fazer')
    else:
        ano = int(ajuste['ano'])
        inst = ajuste.get('alocacao_instancia') or 'tema'
        ficam = [d for d in bc['docs'] if not (d['dados'].get('alocacao_instancia') == inst and int(d['dados']['ano']) == ano)]
        saem = len(bc['docs']) - len(ficam)
        novos = []
        for t in ajuste['temas']:
            if t['tema'] not in montar.TEMAS:
                problemas.append(f'bolsas 2027: tema fora do canonico: {t["tema"]!r}')
            agreg = {}
            for x in t['linhas']:
                k = (x['modalidade'], x['destino'], x['duracao_meses'])
                a = agreg.setdefault(k, {'quantidade': 0, 'valor_total': 0.0, 'valor_unitario': x['valor_unitario']})
                a['quantidade'] += int(x['quantidade'])
                a['valor_total'] = round(a['valor_total'] + float(x['valor_total']), 2)
            for (mod, dest, dur), a in agreg.items():
                novos.append({'id': None, 'merge': False, 'dados': {
                    'ano': ano, 'modalidade': mod, 'destino': dest, 'duracao_meses': dur,
                    'quantidade': a['quantidade'], 'valor_unitario': a['valor_unitario'],
                    'valor_total': a['valor_total'],
                    # A base do teto de 30% de remanejamento passa a ser o quadro
                    # ajustado: foi ele que a plataforma registrou como aprovado.
                    'valor_original_aprovado': a['valor_total'],
                    'alocacao_instancia': inst, 'tema': t['tema'],
                }})
        bc['docs'] = ficam + novos
        print(f'bolsas 2027 ({inst}): {saem} cotas do PDF saem, {len(novos)} do ajuste entram')
        feitas.append(MARCA_BOLSAS)
    # Duracao em todas as cotas, e o id com ela.
    for d in bc['docs']:
        x = d['dados']
        if not x.get('duracao_meses'):
            x['duracao_meses'] = duracao_de(x['modalidade'], x['destino'], x['valor_unitario'])
        if not x.get('duracao_meses'):
            problemas.append(f'bolsas_cotas: sem duracao deduzivel: {x["ano"]} {x["modalidade"]} {x["destino"]} R$ {x["valor_unitario"]}')
            continue
        d['id'] = id_cota(x)
        if int(x['ano']) not in ANOS:
            problemas.append(f'bolsas_cotas: ano fora de 2027-2030 em {d["id"]}')
    vistos = set()
    for d in bc['docs']:
        if d['id'] in vistos:
            problemas.append(f'bolsas_cotas: id repetido {d["id"]}')
        vistos.add(d['id'])
    bc['chave'] = list(montar.CHAVES['bolsas_cotas'])
    bc['substituir'] = True
    bc['observacao'] = ('Substitui: a carga apaga da rede as cotas que nao estao no arquivo (os ids mudaram, '
                        'agora levam a duracao). 2027 dos temas e' + ' o ajuste aprovado em ago/2026; o resto e' + ' o PDF '
                        'com os anos da plataforma (2027-2030).')

    # ── 3. publico/resumo ────────────────────────────────────────────────
    por_colecao = {c['colecao']: c['docs'] for c in pac['colecoes']}
    pub = montar.resumo_publico(por_colecao)
    pub['fonte'] = ('proposta aprovada, marco/2026; exercicios 2027-2030 como na plataforma da CAPES e '
                    'cotas de bolsa de 2027 do ajuste aprovado pelos Coordenadores de Tema (ago/2026), '
                    'atualizacao de outubro/2026')
    cols['publico']['docs'] = [{'id': 'resumo', 'merge': True, 'dados': pub}]

    if problemas:
        print(f'PROBLEMAS ({len(problemas)}), nada gravado:')
        for p in problemas:
            print('  -', p)
        sys.exit(1)

    pac['versao'] = 'proposta_aprovada_2026-03+atualizacao_2026-10'
    pac['gerado_em'] = datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')
    pac['atualizacoes'] = feitas
    fontes = list(pac.get('fontes') or [])
    # Sempre o nome canonico, nao o caminho de onde o arquivo foi lido: senao
    # cada rodada a partir de outra pasta somaria uma entrada diferente.
    for f in ['dados/' + os.path.basename(dados)] + list(ajuste.get('fontes') or []):
        if f not in fontes:
            fontes.append(f)
    pac['fontes'] = fontes
    duvidas = list(pac.get('duvidas') or [])
    nota = ('[atualizar.py] Atualizacao de 10/2026: exercicios 2027-2030 (como na plataforma da CAPES) e ids de '
            'bolsas_cotas com a duracao no fim. As decisoes acima que falam em 2026-2029 ou no id sem duracao '
            'descrevem o estado anterior, da extracao do PDF.')
    if nota not in duvidas:
        duvidas.append(nota)
    pac['duvidas'] = duvidas
    with open(caminho, 'w', encoding='utf-8') as f:
        json.dump(pac, f, ensure_ascii=False, indent=1)

    anos_orc = sorted({int(d['dados']['exercicio']) for d in orc['docs']})
    anos_bc = sorted({int(d['dados']['ano']) for d in bc['docs']})
    cotas = sum(int(d['dados']['quantidade']) for d in bc['docs'])
    valor = round(sum(float(d['dados']['valor_total']) for d in bc['docs']), 2)
    print(f'{os.path.basename(caminho)}: orcamento {len(orc["docs"])} linhas em {anos_orc}, {len(desativar)} a desativar; '
          f'bolsas_cotas {len(bc["docs"])} cotas-documento em {anos_bc}, {cotas} cotas, R$ {valor:,.2f}; '
          f'publico.anos = {pub["anos"]}')


if __name__ == '__main__':
    main()
