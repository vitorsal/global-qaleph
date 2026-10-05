# -*- coding: utf-8 -*-
"""
conferir.py: confere `gaia-proposta.json` contra os contratos do sistema,
antes de qualquer gravacao.

O que confere, e por que cada coisa importa:

  1. id de `orcamento` recalculado por chaveOrcamento (functions/src/
     execucaoFinanceira.ts). Id fora da formula nasce um documento paralelo ao
     que a tela e o callable procuram.
  2. somas do orcamento contra os totais impressos na proposta (6.3).
  3. enums, contra as listas fechadas de `cadastro-campos.js` e do SCHEMA.
  4. ODS de 1 a 17 e siglas de politica publica contra `public/assets/dados/
     politicas.json` (o Anexo IV do edital).
  5. coerencia entre colecoes: o nome do tema tem de ser o MESMO texto em
     plano_acao.nome, temas, orcamento.tema, convenios.tema e
     setor_nao_academico.tema, senao nada casa.
  6. `ordem` de convenios: unica e sem buraco (documento sem ela some da lista).
  7. contagens da proposta: 6 IES, 4 temas, 38 acoes, 250 indicadores.
  8. o que a regra do Firestore vai recusar para um Comite Administrativo da
     IES coordenadora.

Uso:
    python automacao/carga-proposta/conferir.py [caminho/do/gaia-proposta.json]
"""
import collections
import json
import os
import re
import sys
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))

TEMAS = ['Biodiversidade e Sustentabilidade',
         'Saúde Única',
         'Equidade, Diversidade e Redução das Desigualdades',
         'Ciência e Inovação para o Desenvolvimento Sustentável']
SIGLAS = ['UFG', 'IF Goiano', 'URCA', 'UFRRJ', 'UNIFESP', 'UNISC']

# Totais impressos na secao 6.3 da proposta (p. 292-293).
# Os exercicios como a plataforma da CAPES registra (atualizar.py): temas em
# 2027-2030 (o 2026 do PDF virou 2030); custeio do Comite Gestor (missoes,
# acoes institucionais) em 2026-2029, porque o Comite executa desde 2026;
# bolsas do Comite Gestor (UFG) e cotas de bolsa em 2027-2030. Esta
# conferencia nao aceita outra coisa.
ANOS = list(range(2027, 2031))
ANOS_CG_CUSTEIO = list(range(2026, 2030))
# Custeio do Comite Gestor por exercicio: missoes + acoes institucionais das
# seis IES (aba 'Comite Gestor por IES', TOTAL COMITE GESTOR; 2029 traz os
# R$ 0,28 a menos das missoes da UFG).
CUSTEIO_CG_ANO = {2026: 1536819.78, 2027: 1536819.78, 2028: 1536819.78, 2029: 1536819.50}
# Bolsas por exercicio, a unica rubrica que varia de ano para ano: e' o que
# prova que os anos foram remapeados do jeito certo (tema: 2026 do PDF vira
# 2030; Comite Gestor: todos andam um). Os totais de 4 anos nao pegam um
# deslocamento errado; esta tabela pega. Fonte: abas 'Sistema' da planilha de
# adequacoes e 'Bolsas UFG Comite Gestor' da planilha de orcamento (10/2026).
BOLSAS_ANO = {  # 2027, 2028, 2029, 2030
    ('tema', 'Biodiversidade e Sustentabilidade'): [2746459.00, 2776035.00, 2590935.00, 497413.00],
    ('tema', 'Saúde Única'): [1976483.00, 2124785.00, 1527880.00, 1416728.00],
    ('tema', 'Equidade, Diversidade e Redução das Desigualdades'): [1591433.00, 1453878.00, 1494130.00, 1331978.00],
    ('tema', 'Ciência e Inovação para o Desenvolvimento Sustentável'): [1120422.00, 1055022.00, 1192576.00, 1055022.00],
    ('ies', 'UFG'): [357835.00, 277198.00, 299868.00, 200952.00],
}
TOTAIS = {
    'rede': 62394416.28,
    'comite_gestor': 7283131.84,
    'temas': 55111284.44,
    'missoes': 18260052.44,
    'manutencao': 17047331.84,
    'bolsas': 27087032.00,
}
POR_TEMA = {
    'Biodiversidade e Sustentabilidade': 14109102.16,
    'Saúde Única': 15159090.88,
    'Equidade, Diversidade e Redução das Desigualdades': 13801326.76,
    'Ciência e Inovação para o Desenvolvimento Sustentável': 12041764.64,
}
POR_IES_CG = {'UFG': 4163956.84, 'IF Goiano': 569192.52, 'URCA': 569192.52,
              'UFRRJ': 660263.32, 'UNIFESP': 660263.32, 'UNISC': 660263.32}

# Listas fechadas. Fonte: public/redes/assets/cadastro-campos.js e SCHEMA.md.
ENUMS = {
    'orcamento.fonte': ['capes', 'fap', 'contrapartida_ies', 'internacional', 'outra'],
    'orcamento.nivel': ['comite_gestor', 'tema', 'projeto'],
    'orcamento.rubrica': ['missoes_trabalho', 'acoes_institucionais', 'manutencao_projetos', 'bolsas'],
    'orcamento.escopo': ['tema', 'ies'],
    'orcamento.natureza_despesa': ['custeio', 'capital', 'missoes', 'bolsas'],
    'bolsas_cotas.destino': ['exterior', 'brasil'],
    'bolsas_cotas.alocacao_instancia': ['comite_gestor', 'tema', 'projeto'],
    'convenios.tipo': ['cotutela', 'mobilidade_docente', 'mobilidade_discente', 'acordo_cooperacao',
                       'convenio_estagio', 'projeto_conjunto', 'outro'],
    'convenios.status': ['em_negociacao', 'ativo', 'encerrado', 'suspenso'],
    # `brics` entra na lista, e nao e' engano: `regiaoDoPais` em listas.js:200
    # devolve 'brics' SOBRESCREVENDO o continente, porque o Anexo III 6.2.8
    # repete "exceto paises do BRICS" em cada continente. O SCHEMA ainda lista
    # as seis geograficas, e e' ele que esta' atrasado: a tela tem
    # `brics: 'BRICS'` em REGIAO_LABEL e `ehBrics` aceita os dois jeitos
    # (convenios.js:54, 113-119).
    'convenios.regiao': ['africa', 'america_norte', 'america_latina_caribe', 'asia', 'europa',
                         'oceania', 'brics'],
    'convenios.natureza_parceiro': ['academico', 'setor_nao_academico'],
    'convenios.setor_parceiro': ['academico', 'empresarial', 'governo', 'sociedade_civil',
                                 'organismo_internacional'],
    'convenios.origem': ['manual', 'pedido'],
    'setor_nao_academico.tipo_parceiro': ['empresa', 'governo', 'orgao_publico', 'sociedade_civil',
                                          'polo_desenvolvimento', 'instituicao_cultural',
                                          'organismo_internacional'],
    'setor_nao_academico.foco': ['ensino', 'pesquisa', 'extensao', 'inovacao', 'empreendedorismo',
                                 'economia_criativa', 'sustentabilidade'],
    'setor_nao_academico.situacao': ['prospeccao', 'ativa', 'encerrada'],
    'contrapartidas.tipo': ['temas_internacionais_letivas', 'paginas_ppg_outros_idiomas',
                            'treinamento_capacitacao', 'acolhimento_visitantes',
                            'compartilhamento_capacitacao_linguistica', 'financeira',
                            'infraestrutura', 'pessoal', 'manutencao'],
    'contrapartidas.status': ['ofertada', 'em_execucao', 'cumprida', 'nao_cumprida'],
    'documentos.escopo': ['ies', 'bolsa', 'projeto', 'rede'],
    'documentos.status': ['pendente', 'enviado', 'aceito', 'recusado'],
    'documentos.etapa': ['inscricao', 'implementacao', 'chegada', 'retorno', 'intersticio', 'renovacao'],
    'faps.status': ['negociacao', 'vigente', 'encerrado'],
    'riscos.status': ['aberto', 'mitigado', 'fechado'],
    'riscos.probabilidade': ['alta', 'media', 'baixa'],
    'riscos.impacto': ['alto', 'medio', 'baixo'],
    'plano_acao_pei.status': ['aprovado', 'enviado', 'revisao', 'pendente'],
    'diagnostico.papel': ['coordenadora', 'associada'],
    'diagnostico.status': ['enviado', 'pendente'],
    'governanca_ies.pei_publicado': ['sim', 'nao'],
    'governanca_ies.unidade_ri': ['sim', 'em_inclusao', 'nao'],
    'governanca_ies.centro_linguistico': ['sim', 'parceria_externa', 'nao'],
}
RECURSOS_GOV = ['centro_apoio', 'coil', 'plataformas', 'repositorios', 'prog_mobilidade',
                'delegacoes', 'imersao', 'boas_vindas']

# `escritaAdministrativa` de firestore.rules:424-429.
ESCRITA_ADM = {'painel', 'governanca', 'plano_acao', 'plano_acao_pei', 'dimensoes',
               'dimensoes_baseline', 'diagnostico', 'diagnostico_swot', 'termos', 'reunioes',
               'relatorios', 'documentos', 'riscos', 'comunicacao', 'comunicacao_ppgs',
               'contrapartidas', 'faps', 'gestores', 'temas', 'curriculo_internacional'}
# Subcolecoes com match proprio: o generico se exclui delas (rules:565-579).
MATCH_PROPRIO = {'membros', 'gestores', 'temas', 'projetos', 'pedidos', 'contadores'}

erros = []
avisos = []
ok = []


def e(m):
    erros.append(m)


def a(m):
    avisos.append(m)


def k(m):
    ok.append(m)


def slug(s, n=40):
    s = unicodedata.normalize('NFD', str(s if s is not None else ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:n]


def chave_orcamento(d):
    partes = [str(d['exercicio']), slug(d.get('fonte')), slug(d.get('nivel')),
              slug(d.get('rubrica')), slug(d.get('escopo')), slug(d.get('nome'))]
    ies = slug(d.get('ies'))
    if ies and ies != slug(d.get('nome')):
        partes.append(ies)
    return '__'.join(partes)


def reais(v):
    return f'R$ {v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')


def main():
    caminho = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, 'gaia-proposta.json')
    pac = json.load(open(caminho, encoding='utf-8'))
    docs = {c['colecao']: c['docs'] for c in pac['colecoes']}
    cfg = {c['colecao']: c for c in pac['colecoes']}
    total = sum(len(v) for v in docs.values())
    print(f'{os.path.basename(caminho)}: versao {pac["versao"]}, '
          f'{len(docs)} colecoes, {total} documentos\n')

    # ── 1. id do orcamento ────────────────────────────────────────────────
    ruins = [x['id'] for x in docs.get('orcamento', [])
             if x['id'] != chave_orcamento(x['dados'])]
    if ruins:
        e(f'orcamento: {len(ruins)} ids fora de chaveOrcamento (ex.: {ruins[:3]})')
    else:
        k(f'orcamento: os {len(docs.get("orcamento", []))} ids batem com chaveOrcamento')

    # ── 2. somas do orcamento ─────────────────────────────────────────────
    orc = [x['dados'] for x in docs.get('orcamento', [])]
    soma = lambda f: round(sum(x.get('aprovado', 0) for x in orc if f(x)), 2)
    conf = [
        ('total da rede', soma(lambda x: True), TOTAIS['rede']),
        ('Comite Gestor (escopo ies)', soma(lambda x: x.get('escopo') == 'ies'), TOTAIS['comite_gestor']),
        ('temas (escopo tema)', soma(lambda x: x.get('escopo') == 'tema'), TOTAIS['temas']),
        ('missoes', soma(lambda x: x.get('rubrica') == 'missoes_trabalho'), TOTAIS['missoes']),
        ('bolsas', soma(lambda x: x.get('rubrica') == 'bolsas'), TOTAIS['bolsas']),
    ]
    # A proposta soma "acoes institucionais" do Comite Gestor dentro de
    # "Manutencao de projetos" no resumo 6.3.
    manut = soma(lambda x: x.get('rubrica') in ('manutencao_projetos', 'acoes_institucionais'))
    conf.append(('manutencao mais acoes institucionais', manut, TOTAIS['manutencao']))
    for nome, got, esp in conf:
        if abs(got - esp) > 0.01:
            e(f'orcamento {nome}: {reais(got)} no arquivo contra {reais(esp)} na proposta '
              f'(diferenca {reais(got - esp)})')
        else:
            k(f'orcamento {nome}: {reais(got)} bate com a proposta')
    for t, esp in POR_TEMA.items():
        got = soma(lambda x, t=t: x.get('escopo') == 'tema' and x.get('nome') == t)
        if abs(got - esp) > 0.01:
            e(f'orcamento do tema {t}: {reais(got)} contra {reais(esp)}')
    else:
        k('orcamento: os quatro temas batem com 6.2')
    for s, esp in POR_IES_CG.items():
        got = soma(lambda x, s=s: x.get('escopo') == 'ies' and x.get('ies') == s)
        if abs(got - esp) > 0.01:
            e(f'orcamento do Comite Gestor em {s}: {reais(got)} contra {reais(esp)}')
    else:
        k('orcamento: as seis IES do Comite Gestor batem com 6.1')
    erros_ano = 0
    for (escopo, alvo), esperados in BOLSAS_ANO.items():
        for ano, esp in zip(ANOS, esperados):
            got = soma(lambda x, es=escopo, al=alvo, an=ano: x.get('rubrica') == 'bolsas' and x.get('escopo') == es
                       and int(x.get('exercicio') or 0) == an and (x.get('nome') if es == 'tema' else x.get('ies')) == al)
            if abs(got - esp) > 0.01:
                erros_ano += 1
                e(f'bolsas de {alvo} em {ano}: {reais(got)} contra {reais(esp)} nas planilhas da CAPES')
    if not erros_ano:
        k('orcamento: bolsas por tema e ano, e do Comite Gestor UFG por ano, batem com as planilhas da CAPES')
    # As cotas de bolsa cabem na rubrica de bolsas, tema a tema e ano a ano
    # (o teto de cada tema no exercicio). Desde o ajuste de 2027 (ago/2026)
    # a soma e' MENOR que a rubrica: o que o tema nao distribuiu fica como
    # saldo do exercicio e nao passa para o seguinte. Antes a conta exigia
    # igualdade, e um saldo legitimo reprovaria a carga.
    cotas = [x['dados'] for x in docs.get('bolsas_cotas', [])]
    bc = round(sum(c.get('valor_total', 0) for c in cotas), 2)
    if bc > TOTAIS['bolsas'] + 0.01:
        e(f'bolsas_cotas: {reais(bc)} passa dos {reais(TOTAIS["bolsas"])} da rubrica de bolsas')
    else:
        k(f'bolsas_cotas: {reais(bc)} dentro da rubrica de bolsas ({reais(TOTAIS["bolsas"])}; '
          f'saldo nao distribuido {reais(TOTAIS["bolsas"] - bc)})')
    teto = {}
    for x in orc:
        if x.get('rubrica') == 'bolsas':
            alvo = x.get('nome') if x.get('escopo') == 'tema' else x.get('ies')
            teto[(x.get('escopo'), alvo, int(x.get('exercicio') or 0))] = float(x.get('aprovado') or 0)
    usado = {}
    for c in cotas:
        inst = c.get('alocacao_instancia')
        chave = ('tema', c.get('tema'), int(c.get('ano') or 0)) if inst == 'tema' \
            else ('ies', c.get('ies'), int(c.get('ano') or 0))
        usado[chave] = round(usado.get(chave, 0.0) + float(c.get('valor_total') or 0), 2)
    estouros = [f'{ch[1]} {ch[2]}: {reais(v)} contra teto {reais(teto.get(ch, 0))}'
                for ch, v in usado.items() if v > teto.get(ch, 0) + 0.01]
    if estouros:
        e(f'bolsas_cotas: {len(estouros)} tema/ano acima do teto da rubrica: {estouros[:4]}')
    else:
        k(f'bolsas_cotas: {len(usado)} recortes tema/ano e IES/ano, nenhum acima do teto da rubrica')
    sem_dur = [c for c in cotas if not c.get('duracao_meses')]
    desbat = [c for c in cotas if abs(float(c.get('quantidade') or 0) * float(c.get('valor_unitario') or 0)
                                      - float(c.get('valor_total') or 0)) > 1.0]
    if sem_dur:
        e(f'bolsas_cotas: {len(sem_dur)} cotas sem duracao_meses')
    if desbat:
        e(f'bolsas_cotas: {len(desbat)} cotas em que quantidade x valor unitario nao da o total')
    if not sem_dur and not desbat:
        k(f'bolsas_cotas: todas as {len(cotas)} cotas tem duracao e fecham quantidade x valor unitario')
    def anos_de(f):
        return sorted({int(x.get('exercicio') or 0) for x in orc if f(x)})
    a_tema = anos_de(lambda x: x.get('escopo') == 'tema')
    a_cg_custeio = anos_de(lambda x: x.get('escopo') == 'ies' and x.get('rubrica') != 'bolsas')
    a_cg_bolsas = anos_de(lambda x: x.get('escopo') == 'ies' and x.get('rubrica') == 'bolsas')
    anos_bc = sorted({int(c.get('ano') or 0) for c in cotas})
    fora = []
    if a_tema != ANOS:
        fora.append(f'temas {a_tema}')
    if a_cg_custeio != ANOS_CG_CUSTEIO:
        fora.append(f'custeio do Comite Gestor {a_cg_custeio}')
    if a_cg_bolsas != ANOS:
        fora.append(f'bolsas do Comite Gestor {a_cg_bolsas}')
    if anos_bc and (anos_bc[0] < ANOS[0] or anos_bc[-1] > ANOS[-1]):
        fora.append(f'cotas de bolsa {anos_bc}')
    if fora:
        e('exercicios fora do que a plataforma da CAPES registra: ' + '; '.join(fora))
    else:
        k(f'exercicios como na plataforma da CAPES: temas, cotas e bolsas do Comite Gestor em {ANOS[0]}-{ANOS[-1]}, '
          f'custeio do Comite Gestor em {ANOS_CG_CUSTEIO[0]}-{ANOS_CG_CUSTEIO[-1]}')
    erros_cg = 0
    for ano, esp in CUSTEIO_CG_ANO.items():
        got = soma(lambda x, an=ano: x.get('escopo') == 'ies' and x.get('rubrica') != 'bolsas'
                   and int(x.get('exercicio') or 0) == an)
        if abs(got - esp) > 0.01:
            erros_cg += 1
            e(f'custeio do Comite Gestor em {ano}: {reais(got)} contra {reais(esp)} na planilha')
    if not erros_cg:
        k('orcamento: custeio do Comite Gestor por ano (2026-2029) bate com a planilha')

    # linha de IES nao pode ser nivel comite_gestor (orcamento.js:637)
    somem = [x['id'] for x in docs.get('orcamento', [])
             if x['dados'].get('escopo') == 'ies' and x['dados'].get('nivel') == 'comite_gestor']
    if somem:
        e(f'orcamento: {len(somem)} linhas de IES com nivel "comite_gestor" somem da secao '
          f'"Execucao por IFES" (ex.: {somem[:2]})')
    else:
        k('orcamento: nenhuma linha de IES marcada como envelope da rede')

    # ── 3. enums ──────────────────────────────────────────────────────────
    fora = 0
    for chave, validos in ENUMS.items():
        col, campo = chave.split('.')
        for x in docs.get(col, []):
            v = x['dados'].get(campo)
            if v is None or v == '':
                continue
            if v not in validos:
                e(f'{col}/{x["id"]}: {campo}={v!r} fora da lista {validos}')
                fora += 1
    for x in docs.get('governanca_ies', []):
        for r in x['dados'].get('recursos') or []:
            if r not in RECURSOS_GOV:
                e(f'governanca_ies/{x["id"]}: recurso {r!r} fora dos oito do 6.2.1')
                fora += 1
    if not fora:
        k(f'enums: {len(ENUMS)} campos conferidos, nenhum valor fora das listas fechadas')

    # ── 4. ODS e politicas ────────────────────────────────────────────────
    try:
        pol = json.load(open(os.path.join(RAIZ, 'public/assets/dados/politicas.json'), encoding='utf-8'))
        siglas_pol = {str(p['sigla']).strip().upper() for p in pol.get('politicas', [])}
    except Exception as ex:
        siglas_pol = set()
        a(f'politicas.json nao foi lido ({ex}); siglas de politica nao conferidas')
    for x in docs.get('plano_acao', []):
        d = x['dados']
        for o in d.get('ods') or []:
            if not isinstance(o, int) or not 1 <= o <= 17:
                e(f'plano_acao/{x["id"]}: ODS {o!r} fora de 1..17 ou nao numerico')
        if siglas_pol:
            for p in d.get('politicas') or []:
                if str(p).strip().upper() not in siglas_pol:
                    e(f'plano_acao/{x["id"]}: politica {p!r} nao esta no Anexo IV '
                      f'(public/assets/dados/politicas.json)')
    if siglas_pol:
        k(f'politicas: conferidas contra as {len(siglas_pol)} siglas do Anexo IV')

    # ── 5. o nome do tema, igual em toda parte ────────────────────────────
    nomes_pa = [x['dados'].get('nome') for x in docs.get('plano_acao', [])]
    if sorted(nomes_pa) != sorted(TEMAS):
        e(f'plano_acao: nomes {nomes_pa} nao sao os quatro temas canonicos')
    else:
        k('plano_acao: os quatro temas, com a grafia canonica')
    ids_temas = [x['id'] for x in docs.get('temas', [])]
    if sorted(ids_temas) != sorted(TEMAS):
        e(f'temas: ids {ids_temas} deveriam ser o nome exato de cada tema '
          f'(e por ele que membros.tema_id e firestore.rules casam)')
    else:
        k('temas: id igual ao nome do tema, byte a byte')
    for col in ('orcamento', 'convenios', 'setor_nao_academico', 'bolsas_cotas'):
        maus = {x['dados'].get('tema') for x in docs.get(col, [])
                if x['dados'].get('tema') and x['dados']['tema'] not in TEMAS}
        if maus:
            e(f'{col}: tema fora do canonico: {maus}')
    k('tema: a mesma grafia em orcamento, convenios, setor_nao_academico e bolsas_cotas')

    # ies_participantes contra as IES que tem acao no tema
    for x in docs.get('plano_acao', []):
        d = x['dados']
        com_acao = {p.get('ies') for p in d.get('planos') or []}
        com_ppg = {p.get('ies') for p in d.get('ppgs') or []}
        decl = set(d.get('ies_participantes') or [])
        if not com_acao <= decl:
            e(f'plano_acao/{x["id"]}: IES com acao fora de ies_participantes: {com_acao - decl}')
        if not com_ppg <= decl:
            a(f'plano_acao/{x["id"]}: IES com PPG no Anexo I fora de ies_participantes: '
              f'{com_ppg - decl}')
        if decl - com_acao - com_ppg:
            a(f'plano_acao/{x["id"]}: IES declarada sem acao nem PPG: {decl - com_acao - com_ppg}')

    # ── 6. ordem de convenios ─────────────────────────────────────────────
    ords = [x['dados'].get('ordem') for x in docs.get('convenios', [])]
    if None in ords:
        e(f'convenios: {ords.count(None)} documentos sem `ordem` (o Firestore os OMITE '
          f'do resultado de orderBy e eles somem da tela)')
    elif sorted(ords) != list(range(1, len(ords) + 1)):
        e(f'convenios: `ordem` nao e 1..{len(ords)} sem repeticao')
    else:
        k(f'convenios: `ordem` de 1 a {len(ords)}, sem repeticao nem buraco')

    # ── 7. contagens da proposta ──────────────────────────────────────────
    cont = {
        'IES em diagnostico': (len(docs.get('diagnostico', [])), 6),
        'temas': (len(docs.get('plano_acao', [])), 4),
        'acoes (planos[])': (sum(len(x['dados'].get('planos') or []) for x in docs.get('plano_acao', [])), 38),
        'indicadores': (sum(len(x['dados'].get('indicadores') or []) for x in docs.get('plano_acao', [])), 250),
        'PEI por IES': (len(docs.get('plano_acao_pei', [])), 6),
        'governanca_ies': (len(docs.get('governanca_ies', [])), 6),
    }
    for nome, (got, esp) in cont.items():
        if got != esp:
            e(f'contagem de {nome}: {got} no arquivo, {esp} esperados')
    if all(g == x for g, x in cont.values()):
        k('contagens: 6 IES, 4 temas, 38 acoes, 250 indicadores, 6 PEI, 6 governanca_ies')
    porTema = {x['dados']['nome']: len(x['dados'].get('planos') or [])
               for x in docs.get('plano_acao', [])}
    esperado = {TEMAS[0]: 10, TEMAS[1]: 12, TEMAS[2]: 8, TEMAS[3]: 8}
    if porTema != esperado:
        e(f'acoes por tema: {porTema} contra {esperado} (sumario da p. 223-225)')
    else:
        k('acoes por tema: 10, 12, 8 e 8, como o sumario do plano de acao')

    # siglas de IES nos campos de escopo
    for col in ('diagnostico', 'governanca_ies', 'plano_acao_pei', 'contrapartidas', 'faps',
                'documentos', 'convenios', 'setor_nao_academico', 'orcamento', 'bolsas_cotas'):
        maus = {x['dados'].get('ies') for x in docs.get(col, [])
                if x['dados'].get('ies') and x['dados']['ies'] not in SIGLAS}
        if maus:
            e(f'{col}: sigla de IES fora do canonico: {maus}')
    k('sigla de IES: a mesma grafia nas dez colecoes de escopo')

    # ── 8. o que a regra vai recusar ──────────────────────────────────────
    for col in docs:
        if col in MATCH_PROPRIO:
            a(f'{col}: tem match proprio em firestore.rules. '
              + ('`allow write: if isAuth() && isBossOrAdmin()` exige `usuarios/{uid}.role == '
                 '"admin"`, que `criarRede` nao grava: estes documentos VAO SER RECUSADOS pelo '
                 'navegador. Sao opcionais (nenhuma tela os le) e a carga apenas registra a recusa.'
                 if col == 'temas' else 'conferir antes de carregar.'))
    sem_escopo = []
    for col, lst in docs.items():
        if col in ('painel', 'governanca', 'diagnostico_swot', 'temas', 'plano_acao', 'riscos'):
            continue  # faixa REDE: todo membro le, sem filtro por IES
        for x in lst:
            d = x['dados']
            if not (d.get('ies') or d.get('tema') or d.get('sigla')):
                sem_escopo.append(f'{col}/{x["id"]}')
    if sem_escopo:
        a(f'{len(sem_escopo)} documentos sem `ies` nem `tema`: so quem responde pela rede inteira '
          f'os enxerga (firestore.rules:397-409). Ex.: {sem_escopo[:4]}')
    else:
        k('escopo: todo documento fora da faixa REDE tem `ies` ou `tema`')

    # ── 9. PPGs: Anexo I, diagnostico e governanca_ies ────────────────────
    # As quantidades declaradas no formulario de cada IES (bloco "Quantidade de
    # PPG's nota 5/6/7") sao da INSTITUICAO; o Anexo I lista so os PPGs que
    # participam da Rede. Confundir as duas subestima o numero, e foi o que
    # aconteceu em cinco das seis IES antes da correcao.
    DECL = {'UFG': (15, 7, 1), 'IF Goiano': (2, 0, 0), 'URCA': (5, 0, 0),
            'UFRRJ': (6, 1, 1), 'UNIFESP': (17, 8, 5), 'UNISC': (3, 1, 0)}
    gi = {x['dados'].get('ies'): x['dados'] for x in docs.get('governanca_ies', [])}
    dg = {x['dados'].get('sigla'): x['dados'] for x in docs.get('diagnostico', [])}
    ppg_pa = collections.defaultdict(collections.Counter)
    for x in docs.get('plano_acao', []):
        for p in x['dados'].get('ppgs') or []:
            ppg_pa[p.get('ies')][x['dados']['nome']] += 1
    for s, (n5, n6, n7) in DECL.items():
        g = gi.get(s) or {}
        got = (g.get('ppgs_nota_5'), g.get('ppgs_nota_6'), g.get('ppgs_nota_7'))
        if got != (n5, n6, n7):
            e(f'governanca_ies de {s}: ppgs_nota_5/6/7 = {got}, e a IES declarou '
              f'{(n5, n6, n7)} no formulario da proposta')
        # os PPGs do diagnostico tem de ser os mesmos que os temas listam
        no_diag = len(dg.get(s, {}).get('ppgs') or [])
        nos_temas = sum(ppg_pa.get(s, {}).values())
        if no_diag != nos_temas:
            e(f'PPGs de {s}: {no_diag} em diagnostico.ppgs e {nos_temas} somados em '
              f'plano_acao.ppgs; os dois saem do mesmo Anexo I')
    k('PPGs: as quantidades declaradas por IES e a lista do Anexo I batem nas tres colecoes')

    # merge onde o sistema ja escreve
    for col, ids in (('painel', ['config']), ('diagnostico_swot', ['rede']), ('governanca', None)):
        for x in docs.get(col, []):
            if not x.get('merge'):
                e(f'{col}/{x["id"]}: merge false num documento unico que o sistema tambem escreve')
    k('merge: painel/config, governanca e diagnostico_swot gravam sem apagar o que ja existe')

    # ── saida ─────────────────────────────────────────────────────────────
    print('CONFERIDO')
    for m in ok:
        print('  ok   ', m)
    if avisos:
        print('\nAVISOS (nao impedem a carga)')
        for m in avisos:
            print('  !    ', m)
    if erros:
        print(f'\nERROS ({len(erros)})')
        for m in erros:
            print('  ERRO ', m)
        sys.exit(1)
    print('\nnenhum erro.')


if __name__ == '__main__':
    main()
