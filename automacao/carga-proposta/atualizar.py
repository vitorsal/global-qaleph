# -*- coding: utf-8 -*-
"""
atualizar.py: aplica a gaia-proposta.json os dados atualizados que a PRPG
mandou em outubro de 2026 (as duas planilhas de orcamento e de adequacao de
bolsas), SEM voltar ao PDF. Tres mudancas:

  1. EXERCICIOS como a plataforma da CAPES registra. Nas linhas de TEMA,
     2027 a 2030: o primeiro ano do PDF (2026) vira o ultimo (2030) e
     2027-2029 ficam onde estao (abas 'Sistema' e 'Orcamento por PPG e
     Ano'). No COMITE GESTOR (escopo ies) o custeio (missoes, acoes
     institucionais) FICA em 2026-2029 como no PDF, porque o Comite executa
     desde 2026 (lembrete do usuario em 04/10/2026); so' as bolsas dele (UFG)
     andam um ano, 2027-2030, como a aba 'Bolsas UFG Comite Gestor'. Os
     totais nao mudam, so' o rotulo do ano. O id de `orcamento` leva o
     exercicio (chaveOrcamento), entao os documentos que mudam de ano
     deixam de existir com o id antigo e vao na lista `desativar` da
     colecao: a carga apaga os sem execucao e marca `ativa: false` os com
     execucao lancada (ver execucaoFinanceira.ts). Os que ficam com o mesmo
     id sao atualizados por merge e os de 2030 nascem.
     A PRIMEIRA carga de 04/10 (15h29) tinha andado tambem o custeio do
     Comite Gestor; RETIRAR_TAMBEM lista as 12 linhas de 2030 que ela criou,
     para a carga seguinte as tirar da rede.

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
import re
import sys
import unicodedata
from datetime import datetime, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import montar     # noqa: E402  (CHAVES, slug, resumo_publico)
import conferir   # noqa: E402  (chave_orcamento)

MARCA_ANOS = 'exercicios_plataforma_v2'
# A marca da primeira versao, que andava tambem o custeio do Comite Gestor:
# arquivo com ela nao se corrige por cima, refaz-se do PDF (montar.py).
MARCA_ANOS_ERRADA = 'exercicios_2027_2030'
MARCA_BOLSAS = 'bolsas_2027_ajuste_ago2026'
ANOS = list(range(2027, 2031))             # temas, cotas de bolsa, bolsas do CG
ANOS_CG_CUSTEIO = list(range(2026, 2030))  # missoes e acoes institucionais do CG
# Linhas de custeio do Comite Gestor em 2030 que a primeira carga de
# 04/10/2026 criou com o mapeamento errado: nao estao no arquivo e a carga
# seguinte precisa tira-las da rede (sem execucao, saem).
RETIRAR_TAMBEM = [
    f'2030__capes__tema__{rubrica}__ies__{ies}'
    for ies in ('ufg', 'if-goiano', 'urca', 'ufrrj', 'unifesp', 'unisc')
    for rubrica in ('missoes-trabalho', 'acoes-institucionais')
]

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


def chave_ppg(ies, nome):
    """(IES, nome sem acento, sem parenteses, so' letras e numeros): e' por ela
    que o PPG da planilha casa com o do diagnostico, que vem ora em
    maiusculas, ora com sigla entre parenteses ("Enfermagem e Saude (PPGENFS)")."""
    s = re.sub(r'\([^)]*\)', ' ', str(nome or ''))
    s = unicodedata.normalize('NFD', s)
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
    return (str(ies or '').strip(), s)


# Nome na planilha -> nome no diagnostico, quando a normalizacao nao basta.
APELIDOS_PPG = {
    ('UFG', 'ciencias da computacao'): 'ciencia da computacao',
    ('URCA', 'diversidade biologica'): 'diversidade biologica e recursos naturais',
    ('URCA', 'mestrado profissional em educacao'): 'educacao',
}


def anexar_orcamento_ppgs(pub, dados):
    """Poe em cada `publico.ppgs[i].orcamento` o rateio por exercicio e rubrica
    da planilha (dados/ppgs-orcamento.json), casando por IES e nome. Todos os
    54 tem de casar, um a um; sobrar ou faltar e' erro, nao silencio."""
    problemas = []
    por_chave = {}
    for p in pub.get('ppgs') or []:
        por_chave[chave_ppg(p.get('ies'), p.get('ppg'))] = p
    usados = set()
    for q in dados.get('ppgs') or []:
        k = chave_ppg(q['ies'], q['ppg'])
        k = (k[0], APELIDOS_PPG.get(k, k[1]))
        alvo = por_chave.get(k)
        if not alvo:
            problemas.append(f'ppgs: {q["ies"]} / {q["ppg"]!r} da planilha nao existe no diagnostico')
            continue
        if k in usados:
            problemas.append(f'ppgs: {q["ies"]} / {q["ppg"]!r} casou duas vezes')
        usados.add(k)
        alvo['orcamento'] = {
            'anos': list(q['anos']),
            'bolsas': q['rubricas']['bolsas'],
            'missoes_trabalho': q['rubricas']['missoes_trabalho'],
            'manutencao_projetos': q['rubricas']['manutencao_projetos'],
            'total': q['por_ano'],
            'totais': q['totais'],
            'cotas': q.get('cotas') or {},
        }
    sem = [f'{p.get("ies")} / {p.get("ppg")}' for p in pub.get('ppgs') or [] if not p.get('orcamento')]
    if sem:
        problemas.append(f'ppgs: {len(sem)} sem orcamento na planilha: {sem[:6]}')
    pub['ppgs_orcamento'] = {
        'anos': dados.get('anos'),
        'total': dados.get('total'),
        'nota': ('Distribuição estimada por programa: rateio proporcional da proposta (ago/2026), anterior à '
                 'conversão final das bolsas de 2027. O teto que vale é o do tema. Valores arredondados ao '
                 'centavo: linhas e colunas podem diferir em 1 ou 2 centavos.'),
        'fonte': 'planilha de adequações da Rede GAIA (PRPG/UFG, 10/2026)',
    }
    print(f'ppgs: {len(usados)} de {len(pub.get("ppgs") or [])} com orcamento proprio')
    return problemas


def novo_ano(ano, de_tema, bolsas=True):
    """Tema: o 2026 do PDF vira 2030, o resto fica. Comite Gestor: as bolsas
    andam um ano (comecam em 2027, aba 'Bolsas UFG Comite Gestor'); o
    custeio fica em 2026-2029, porque o Comite executa desde 2026."""
    ano = int(ano)
    if de_tema:
        return 2030 if ano == 2026 else ano
    return ano + 1 if bolsas else ano


def main():
    caminho = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'gaia-proposta.json')
    dados = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, 'dados', 'bolsas-2027-ajuste.json')
    pac = json.load(open(caminho, encoding='utf-8'))
    ajuste = json.load(open(dados, encoding='utf-8'))
    feitas = list(pac.get('atualizacoes') or [])
    if MARCA_ANOS_ERRADA in feitas:
        sys.exit('este arquivo tem o mapeamento de anos da primeira versao (custeio do Comite Gestor andado); '
                 'refaca-o do PDF com montar.py e rode atualizar.py de novo')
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
            x['exercicio'] = novo_ano(x['exercicio'], x.get('escopo') == 'tema', x.get('rubrica') == 'bolsas')
            d['id'] = conferir.chave_orcamento(x)
        for d in cols['bolsas_cotas']['docs']:
            x = d['dados']
            x['ano'] = novo_ano(x['ano'], x.get('alocacao_instancia') == 'tema')
        feitas.append(MARCA_ANOS)
    ids_depois = {d['id'] for d in orc['docs']}
    desativar = sorted(set(orc.get('desativar') or [])
                       | {i for i in ids_antes if i not in ids_depois}
                       | {i for i in RETIRAR_TAMBEM if i not in ids_depois})
    orc['desativar'] = desativar
    orc['observacao'] = ('Exercicios como na plataforma da CAPES (atualizacao de 10/2026): temas 2027-2030, custeio do '
                         'Comite Gestor 2026-2029, bolsas do Comite Gestor 2027-2030. '
                         f'{len(desativar)} linhas saem de cena (as de tema em 2026, as bolsas da UFG em 2026 e as 12 de '
                         'custeio do Comite em 2030 da primeira carga): a carga apaga as sem execucao e desativa as com.')
    vistos = set()
    for d in orc['docs']:
        x = d['dados']
        if d['id'] in vistos:
            problemas.append(f'orcamento: id repetido {d["id"]}')
        vistos.add(d['id'])
        permitidos = ANOS_CG_CUSTEIO if (x.get('escopo') == 'ies' and x.get('rubrica') != 'bolsas') else ANOS
        if int(x['exercicio']) not in permitidos:
            problemas.append(f'orcamento: exercicio fora de {permitidos[0]}-{permitidos[-1]} em {d["id"]}')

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

    # ── 4. orcamento por PPG, para o clique no nome do PPG na abertura ───
    caminho_ppgs = sys.argv[3] if len(sys.argv) > 3 else os.path.join(AQUI, 'dados', 'ppgs-orcamento.json')
    if os.path.isfile(caminho_ppgs):
        problemas += anexar_orcamento_ppgs(pub, json.load(open(caminho_ppgs, encoding='utf-8')))
    else:
        print(f'sem {os.path.basename(caminho_ppgs)}: os PPGs ficam sem orcamento proprio')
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
