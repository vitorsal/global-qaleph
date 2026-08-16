# -*- coding: utf-8 -*-
"""
dimensoes_calcular.py — valor dos indicadores DERIVAVEIS do Anexo III.

O cadastro manual do valor acabou. O que da para derivar das colecoes que a
rede ja alimenta e calculado aqui, todo dia; o resto entra por
`importar_dimensoes.py`. Nenhum dos dois caminhos passa pela tela.

Cada documento gravado carrega a memoria do calculo — `origem`, `formula`,
`fontes`, `calculado_em` — para que o numero possa ser conferido sem abrir o
codigo. Um indicador sem essa memoria e um numero sem procedencia, e a CAPES
vai perguntar de onde ele veio.

DUAS REGRAS QUE PARECEM DETALHE E NAO SAO
-----------------------------------------

1. Nunca gravar `valor` sem `meta`.
   O percentual da dimensao e `soma(valor)/soma(meta)` dos seus indicadores, e
   a tela trata meta ausente como 1 (dimensoes.js: `m = i.meta === 0 ? 1 :
   i.meta`). Um indicador com valor 42 e meta ausente empurra a dimensao
   inteira para 100%. Por isso: quando a formula nao tem denominador natural,
   este script SO atualiza documento que ja existe (com meta posta por
   `importar_dimensoes.py` ou pela callable `definirMetaDimensao`). O que
   ficou de fora vai listado em `dimensoes/_calculo.aguardando_meta`.

2. Colecao-fonte vazia nao vira zero.
   Rede recem-criada nao tem convenio nenhum; gravar "0 convenios ativos" seria
   afirmar uma medicao que ninguem fez. Fonte vazia => o indicador nao e
   gravado. Fonte com dado mas sem nada no periodo => zero legitimo, gravado.

O QUE E `meta` AQUI
-------------------
Meta e alvo, nao medicao — nao se deriva de dado nenhum. Este script so a
escreve quando a propria formula define o denominador (universo de IES, de
PPGs, ou 100 num indicador percentual). Fora disso a meta e humana e este
script nao encosta nela.

Uso:
    python dimensoes_calcular.py --dry-run
    python dimensoes_calcular.py --rede gaia --ano 2026
    python dimensoes_calcular.py --explicar          # so mostra o catalogo
"""

import os
import sys
import unicodedata
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib.coletor import Coletor  # noqa: E402
from _lib import contexto  # noqa: E402

NOME = 'dimensoes_calcular'

# Campos que ESTE script gerencia. O que estiver fora daqui e de outra pessoa:
# `meta` (alvo, humano ou da callable), `ordem` (apresentacao) e qualquer campo
# que o dono da rede tenha acrescentado a mao.
CAMPOS_GERIDOS = [
    'dim', 'nome', 'unidade', 'tipo', 'valor', 'fonte_auto',
    'origem', 'formula', 'fontes', 'limitacao', 'observacao',
    'periodo_referencia', 'atualizado_por',
]


# ─────────────────────────────────────────────────────────────────────────
# Coercoes. O dado do banco nao e confiavel: campo ausente, numero em string,
# enum com caixa trocada. Toda leitura passa por aqui.
# ─────────────────────────────────────────────────────────────────────────

def _n(v, padrao=0.0):
    try:
        x = float(v)
    except (TypeError, ValueError):
        return padrao
    return x if x == x else padrao          # x != x => NaN


def _s(v):
    return str(v).strip() if v not in (None, '') else ''


def _enum(v):
    """Enum normalizado: minusculo, sem acento, sem espaco nas pontas."""
    return _sem_acento(_s(v)).lower()


def _sem_acento(s):
    return unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode()


def _chave_texto(v):
    """Chave de deduplicacao de texto livre: sem acento, minusculo, espaco unico."""
    return ' '.join(_sem_acento(v).lower().split())


def _ano(v):
    """Ano de 'AAAA', 'AAAA-MM', 'AAAA-MM-DD' ou number. 0 quando nao da."""
    s = _s(v)
    if len(s) >= 4 and s[:4].isdigit():
        return int(s[:4])
    n = int(_n(v))
    return n if 1900 <= n <= 2100 else 0


def _eh_brasil(v):
    """Pais vazio conta como Brasil: o cadastro nacional costuma omitir o pais."""
    return _chave_texto(v) in ('', 'brasil', 'brazil', 'br')


def _lista(v):
    return v if isinstance(v, list) else []


def _obj(v):
    return v if isinstance(v, dict) else {}


# ─────────────────────────────────────────────────────────────────────────
# Resultado de um calculo
# ─────────────────────────────────────────────────────────────────────────

class Medida:
    """
    Resultado de uma formula.

    `meta=None` significa "esta formula nao define denominador" — e o que faz o
    indicador depender de meta humana (ver regra 1 no cabecalho).
    `limitacao` e o ponto cego conhecido do numero; vai gravado no documento
    para viajar junto com ele.
    """

    def __init__(self, valor, meta=None, limitacao=None):
        self.valor = round(valor, 2) if isinstance(valor, float) else valor
        self.meta = meta
        self.limitacao = limitacao


# ─────────────────────────────────────────────────────────────────────────
# Recortes reusados por varias formulas
# ─────────────────────────────────────────────────────────────────────────

def _registro(b, tipo):
    return [x for x in b['curriculo_internacional'] if _enum(x.get('registro')) == tipo]


def _disciplinas(b):
    return _registro(b, 'disciplina')


def _cursos(b):
    return _registro(b, 'curso')


def _eventos(b):
    return _registro(b, 'evento')


def _ies_da_rede(b):
    """
    Universo de IES. `diagnostico` e o cadastro de IES do sistema (uma IES por
    documento); `curriculo_internacional` registro='ies' e o segundo melhor.
    """
    siglas = {_chave_texto(d.get('sigla')) for d in b['diagnostico'] if _s(d.get('sigla'))}
    if siglas:
        return siglas
    return {_chave_texto(r.get('sigla')) for r in _registro(b, 'ies') if _s(r.get('sigla'))}


def _ppgs_da_rede(b):
    """
    Universo de PPGs. Preferimos `curriculo_internacional` registro='ies', que
    lista exatamente os PPGs considerados nas Dimensoes 3 e 4; `diagnostico`
    .ppgs[] e o fallback.
    """
    ppgs = set()
    for r in _registro(b, 'ies'):
        for p in _lista(r.get('ppgs')):
            if _s(p):
                ppgs.add(_chave_texto(p))
    if ppgs:
        return ppgs
    for d in b['diagnostico']:
        for p in _lista(d.get('ppgs')):
            nome = p.get('nome') if isinstance(p, dict) else p
            if _s(nome):
                ppgs.add(_chave_texto(nome))
    return ppgs


def _paises_da_afiliacao(afil):
    """
    O Scopus termina cada bloco de afiliacao com o pais, e os blocos vem
    separados por ';'. Mesma regra de ferramentas/importar-scopus.py — se ela
    mudar la, muda aqui.
    """
    saida = set()
    for bloco in _s(afil).split(';'):
        partes = [p.strip() for p in bloco.split(',') if p.strip()]
        if partes:
            saida.add(_chave_texto(partes[-1]))
    return saida


def _media_4_periodos(dis, valor_de):
    """
    Media anual dos 4 periodos letivos mais recentes.

    O divisor e SEMPRE 4 (FAQ Q26 do edital), mesmo quando ha menos periodos
    registrados — e por isso que o resultado sai subestimado no comeco da
    vigencia, e por isso que isso vira limitacao no documento.
    """
    periodos = sorted({_s(d.get('periodo')) for d in dis if _s(d.get('periodo'))})[-4:]
    if not periodos:
        return None, 0
    soma = sum(valor_de(d) for d in dis if _s(d.get('periodo')) in periodos)
    return soma / 4.0, len(periodos)


def _lim_periodos(n):
    if n >= 4:
        return None
    return (f'So ha {n} periodo(s) letivo(s) registrado(s) em curriculo_internacional. '
            'O divisor continua 4 (FAQ Q26), entao a media sai subestimada ate a '
            'rede acumular quatro periodos.')


# ─────────────────────────────────────────────────────────────────────────
# DIMENSAO 1 — Governanca e compromisso institucional
# ─────────────────────────────────────────────────────────────────────────

def _d1_pei(b, ctx):
    ies = _ies_da_rede(b)
    if not b['plano_acao_pei'] or not ies:
        return None
    vigentes = {_chave_texto(p.get('ies')) for p in b['plano_acao_pei']
                if _enum(p.get('status')) in ('aprovado', 'enviado') and _s(p.get('ies'))}
    return Medida(len(vigentes & ies), meta=len(ies))


def _d1_normativos(b, ctx):
    total = 0
    com_campo = 0
    for d in b['diagnostico']:
        norm = _obj(d.get('governanca_institucional')).get('normativos')
        if isinstance(norm, list):
            com_campo += 1
            total += len(norm)
    if not com_campo:
        return None                          # campo ainda nao existe no dado
    lim = None
    if com_campo < len(b['diagnostico']):
        lim = (f'{com_campo} de {len(b["diagnostico"])} IES tem '
               'governanca_institucional.normativos[] preenchido; as demais entram como zero.')
    return Medida(total, limitacao=lim)


def _d1_orcamento_proprio(b, ctx):
    """
    Recurso PROPRIO da IES, nao o da CAPES. A separacao depende de
    `orcamento.fonte`; sem esse campo as duas coisas viram um numero so, e ai
    o indicador diria o contrario do que promete.
    """
    com_fonte = [o for o in b['orcamento'] if _s(o.get('fonte'))]
    if not com_fonte:
        return None
    proprio = [o for o in com_fonte if _enum(o.get('fonte')) == 'contrapartida_ies'
               and (not ctx['ano'] or not _n(o.get('exercicio')) or _ano(o.get('exercicio')) == ctx['ano'])]
    executado = sum(_n(o.get('executado')) for o in proprio)
    aprovado = sum(_n(o.get('aprovado')) for o in proprio)
    lim = None
    faltam = len(b['orcamento']) - len(com_fonte)
    if faltam:
        lim = (f'{faltam} linha(s) de orcamento sem o campo `fonte` ficaram de fora: sem ele '
               'nao da para dizer se o recurso e proprio da IES ou da CAPES.')
    # Aqui a meta E derivavel: o alvo do executado e o proprio aprovado da mesma
    # rubrica no exercicio.
    return Medida(executado, meta=aprovado if aprovado > 0 else None, limitacao=lim)


def _d1_gestao_em_foruns(b, ctx):
    if not b['mobilidade']:
        return None
    n = sum(1 for x in b['mobilidade']
            if _ano(x.get('ano')) == ctx['ano']
            and 'comite_gestor' in (_enum(x.get('tipo_missao')), _enum(x.get('nivel_alocacao'))))
    return Medida(n, limitacao=(
        'Conta so o deslocamento registrado em `mobilidade` como missao de Comite Gestor. '
        'Participacao em forum por conta propria, ou remota, nao gera documento em '
        'mobilidade (`formato` presencial/virtual e campo recomendado ainda nao adotado) '
        'e portanto nao e contada.'))


# ─────────────────────────────────────────────────────────────────────────
# DIMENSAO 2 — Cooperacao e visibilidade internacional
# ─────────────────────────────────────────────────────────────────────────

def _convenios_ativos(b):
    return [c for c in b['convenios'] if _enum(c.get('status')) == 'ativo']


def _d2_convenios_ativos(b, ctx):
    if not b['convenios']:
        return None
    return Medida(len(_convenios_ativos(b)))


def _d2_paises_parceiros(b, ctx):
    if not b['convenios']:
        return None
    paises = {_chave_texto(c.get('pais')) for c in _convenios_ativos(b)
              if _s(c.get('pais')) and not _eh_brasil(c.get('pais'))}
    return Medida(len(paises))


def _d2_ies_estrangeiras(b, ctx):
    """
    Contagem de PARCEIROS distintos, nao de acordos: a mesma universidade pode
    ter tres convenios. A chave e o `ror_id` (id estavel, posto por
    instituicoes_ror.py); sem ele cai no nome normalizado, e ai duas grafias do
    mesmo parceiro contam duas vezes.
    """
    if not b['convenios']:
        return None
    chaves = set()
    sem_ror = 0
    for c in _convenios_ativos(b):
        if _enum(c.get('natureza_parceiro')) == 'setor_nao_academico':
            continue
        if _eh_brasil(c.get('pais')):
            continue
        chave = _s(c.get('ror_id'))
        if not chave:
            sem_ror += 1
            chave = _chave_texto(c.get('instituicao'))
        if chave:
            chaves.add(chave)
    lim = None
    if sem_ror:
        lim = (f'{sem_ror} convenio(s) sem `ror_id`: a deduplicacao cai no nome digitado, '
               'entao grafias diferentes do mesmo parceiro inflam a contagem. '
               'O coletor instituicoes_ror.py resolve isso.')
    return Medida(len(chaves), limitacao=lim)


def _d2_visitas_recebidas(b, ctx):
    if not b['mobilidade']:
        return None
    n = sum(1 for x in b['mobilidade']
            if _enum(x.get('sentido')) == 'in'
            and _enum(x.get('modalidade')) == 'missao'
            and _ano(x.get('ano')) == ctx['ano'])
    return Medida(n, limitacao=(
        'Conta a visita que virou documento em `mobilidade` (modalidade=missao, sentido=in). '
        'Visita institucional sem apoio financeiro da rede costuma nao ser cadastrada e '
        'fica fora.'))


def _d2_eventos_sediados(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    return Medida(sum(1 for e in ev if _ano(e.get('data_inicio')) == ctx['ano']))


# ─────────────────────────────────────────────────────────────────────────
# DIMENSOES 3 e 4 — o conjunto de indicadores e o do d3d4-calc.js
#
# Nao e escolha estetica. A tela (dimensoes.js:220) calcula o percentual de D3
# e D4 chamando window.D3D4 sempre que ha registro em curriculo_internacional,
# ignorando os indicadores gravados no banco. Se gravassemos aqui outro
# conjunto de indicadores, o painel mostraria uma lista de numeros que nao
# explica o percentual exibido logo acima dela. Espelhar as formulas de
# /assets/js/d3d4-calc.js mantem banco e tela dizendo a mesma coisa.
# ─────────────────────────────────────────────────────────────────────────

def _d3_disciplinas_le(b, ctx):
    dis = _disciplinas(b)
    if not dis:
        return None
    media, n = _media_4_periodos(dis, lambda d: 1)
    if media is None:
        return None
    return Medida(round(media, 1), limitacao=_lim_periodos(n))


def _d3_discentes(b, ctx):
    dis = _disciplinas(b)
    if not dis:
        return None
    media, n = _media_4_periodos(dis, lambda d: _n(d.get('discentes_matriculados')))
    if media is None:
        return None
    return Medida(int(round(media)), limitacao=_lim_periodos(n))


def _d3_idiomas(b, ctx):
    dis = _disciplinas(b)
    if not dis:
        return None
    return Medida(len({_enum(d.get('idioma')) for d in dis if _s(d.get('idioma'))}))


def _d3_ppgs_cobertos(b, ctx):
    dis = _disciplinas(b)
    ppgs = _ppgs_da_rede(b)
    if not dis or not ppgs:
        return None
    com = {_chave_texto(d.get('ppg')) for d in dis if _s(d.get('ppg'))}
    # Denominador natural: e indicador percentual, a meta e 100.
    return Medida(int(round(len(com & ppgs) * 100.0 / len(ppgs))), meta=100)


def _d3_cursos_capacitacao(b, ctx):
    cur = _cursos(b)
    if not cur:
        return None
    return Medida(sum(1 for c in cur if _enum(c.get('status')) != 'planejado'))


def _d3_portugues_estrangeiros(b, ctx):
    cur = _cursos(b)
    if not cur:
        return None
    tem = any(_enum(c.get('tipo')) == 'portugues_estrangeiros' for c in cur)
    return Medida(1 if tem else 0, meta=1)


def _d3_compartilhados(b, ctx):
    cur = _cursos(b)
    if not cur:
        return None
    return Medida(sum(1 for c in cur if c.get('compartilhado_rede') is True))


def _d4_eventos(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    return Medida(len(ev))


def _d4_publico_total(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    return Medida(int(sum(_n(e.get('publico_estimado')) for e in ev)))


def _d4_publico_internacional(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    return Medida(int(sum(_n(e.get('publico_internacional')) for e in ev)))


def _d4_paises(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    paises = set()
    for e in ev:
        for p in _lista(e.get('paises_representados')):
            if _s(p):
                paises.add(_chave_texto(p))
    return Medida(len(paises))


def _d4_tipos(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    return Medida(len({_enum(e.get('tipo')) for e in ev if _s(e.get('tipo'))}))


def _d4_multilingues(b, ctx):
    ev = _eventos(b)
    if not ev:
        return None
    multi = sum(1 for e in ev if len(_lista(e.get('idiomas'))) > 1)
    return Medida(int(round(multi * 100.0 / len(ev))), meta=100)


def _d4_ies_com_evento(b, ctx):
    ev = _eventos(b)
    ies = _ies_da_rede(b)
    if not ev or not ies:
        return None
    com = {_chave_texto(e.get('ies')) for e in ev if _s(e.get('ies'))}
    return Medida(int(round(len(com & ies) * 100.0 / len(ies))), meta=100)


# ─────────────────────────────────────────────────────────────────────────
# DIMENSAO 5 — Mobilidade academica internacional
# ─────────────────────────────────────────────────────────────────────────

def _mobilidade_por_sentido(sentido):
    def calc(b, ctx):
        if not b['mobilidade']:
            return None
        docs = [x for x in b['mobilidade']
                if _enum(x.get('sentido')) == sentido and _ano(x.get('ano')) == ctx['ano']]
        ids = [_s(x.get('beneficiario_id')) for x in docs]
        if docs and all(ids):
            return Medida(len(set(ids)))
        # Sem beneficiario_id a unidade deixa de ser a PESSOA e passa a ser o
        # DESLOCAMENTO: quem viajou duas vezes conta duas.
        return Medida(len(docs), limitacao=(
            f'{sum(1 for i in ids if not i)} de {len(docs)} deslocamento(s) sem '
            '`beneficiario_id`; a contagem e de deslocamentos, nao de pessoas distintas.'
        ) if docs else None)
    return calc


def _d5_investido(b, ctx):
    """
    Custo das missoes, somado da memoria de calculo de cada uma (Anexo V:
    passagem + auxilio diario + seguro-saude). Nao usa `orcamento` de proposito:
    linha orcamentaria e previsao por rubrica, nao gasto por deslocamento, e
    misturar as duas produz um numero que nao fecha com nenhuma das duas.
    """
    if not b['mobilidade']:
        return None
    do_ano = [x for x in b['mobilidade'] if _ano(x.get('ano')) == ctx['ano']]
    total = 0.0
    com_custo = 0
    for x in do_ano:
        v = _n(_obj(x.get('custo')).get('total')) or _n(_obj(x.get('custos')).get('valor_total'))
        if v:
            com_custo += 1
            total += v
    if not com_custo:
        return None
    lim = ('Soma so o custo da missao (passagem, diaria, seguro). Bolsa dos Anexos VI/VII '
           'e outra rubrica e nao entra.')
    if com_custo < len(do_ano):
        lim += f' {len(do_ano) - com_custo} de {len(do_ano)} deslocamento(s) sem custo preenchido.'
    return Medida(total, limitacao=lim)


def _d5_docentes_missao_curta(b, ctx):
    if not b['mobilidade']:
        return None
    base = [x for x in b['mobilidade']
            if _enum(x.get('sentido')) == 'out'
            and _enum(x.get('vinculo')) == 'docente'
            and _enum(x.get('modalidade')) == 'missao'
            and _ano(x.get('ano')) == ctx['ano']]
    com_dias = [x for x in base if _n(x.get('dias')) > 0]
    if base and len(com_dias) == len(base):
        # Missao de trabalho e elegivel entre 7 e 20 dias (Anexo V).
        return Medida(sum(1 for x in base if 7 <= _n(x.get('dias')) <= 20))
    return Medida(len(base), limitacao=(
        '"Curta" e a missao de 7 a 20 dias (Anexo V), mas `dias` esta preenchido em '
        f'{len(com_dias)} de {len(base)} registro(s) — a contagem inclui missoes de '
        'duracao desconhecida.') if base else None)


def _d5_posdocs_estrangeiros(b, ctx):
    if not b['mobilidade']:
        return None
    n = sum(1 for x in b['mobilidade']
            if _enum(x.get('sentido')) == 'in'
            and _enum(x.get('modalidade')) == 'pos_doutorado'
            and _ano(x.get('ano')) == ctx['ano'])
    return Medida(n)


# ─────────────────────────────────────────────────────────────────────────
# DIMENSAO 6 — Producao intelectual internacionalizada
# ─────────────────────────────────────────────────────────────────────────

def _validadas(b):
    return [p for p in b['producao_cientifica'] if _enum(p.get('status')) == 'validado']


def _d6_coautoria_internacional(b, ctx):
    if not b['producao_cientifica']:
        return None
    val = _validadas(b)
    n = sum(1 for p in val if _enum(p.get('coautoria')) == 'internacional')
    # A Dimensao 6 conta veiculo internacional OU coautoria estrangeira. Este
    # indicador so tem "coautoria" no nome; o que fica de fora vai declarado.
    so_veiculo = sum(1 for p in val
                     if p.get('veiculo_internacional') is True
                     and _enum(p.get('coautoria')) != 'internacional')
    lim = None
    if so_veiculo:
        lim = (f'{so_veiculo} publicacao(oes) validada(s) sai(em) em veiculo internacional sem '
               'coautor estrangeiro. A Dimensao 6 as considera, este indicador nao — ele conta '
               'coautoria. Sao numeros diferentes de proposito.')
    return Medida(n, limitacao=lim)


def _d6_paises_coautoria(b, ctx):
    if not b['producao_cientifica']:
        return None
    val = _validadas(b)
    com_afil = [p for p in val if _s(p.get('affiliations'))]
    if not com_afil:
        return None
    paises = set()
    for p in com_afil:
        for pais in _paises_da_afiliacao(p.get('affiliations')):
            if pais and not _eh_brasil(pais):
                paises.add(pais)
    lim = None
    if len(com_afil) < len(val):
        lim = (f'{len(val) - len(com_afil)} de {len(val)} publicacoes validadas nao tem '
               '`affiliations` (registro fora do export Scopus) e nao contribuem com pais.')
    return Medida(len(paises), limitacao=lim)


# ─────────────────────────────────────────────────────────────────────────
# DIMENSAO 7 — Acoes com setor nao academico
# ─────────────────────────────────────────────────────────────────────────

def _snac_ativas(b, tipos, so_exterior):
    saida = []
    for s in b['setor_nao_academico']:
        if _enum(s.get('situacao')) != 'ativa':
            continue
        if _enum(s.get('tipo_parceiro')) not in tipos:
            continue
        if so_exterior and _eh_brasil(s.get('pais')):
            continue
        saida.append(s)
    return saida


def _d7_setor_privado(b, ctx):
    if not b['setor_nao_academico']:
        return None
    return Medida(len(_snac_ativas(b, ('empresa',), True)))


def _d7_organismos(b, ctx):
    if not b['setor_nao_academico']:
        return None
    return Medida(len(_snac_ativas(b, ('organismo_internacional',), False)), limitacao=(
        '`setor_nao_academico` guarda "uma parceria ou acao"; o indicador fala em PROJETO. '
        'Sem ligacao com a colecao `projetos`, o que se conta e parceria ativa com organismo '
        'internacional, nao projeto formalizado.'))


def _d7_ongs(b, ctx):
    if not b['setor_nao_academico']:
        return None
    n = len(_snac_ativas(b, ('sociedade_civil',), True))
    classificados = sum(1 for c in b['convenios'] if _s(c.get('setor_parceiro')))
    lim = ('Conta o que esta em `setor_nao_academico`. Acordo com ONG cadastrado em '
           '`convenios` so entraria pelo campo `setor_parceiro`, preenchido hoje em '
           f'{classificados} de {len(b["convenios"])} convenio(s) — enquanto isso, os dois '
           'cadastros podem se sobrepor ou se omitir.')
    return Medida(n, limitacao=lim)


# ─────────────────────────────────────────────────────────────────────────
# CATALOGO
#
# id estavel: e a chave do documento em redes/{rede}/dimensoes. Trocar um id
# cria um indicador novo e abandona o antigo com o valor velho na tela.
# ─────────────────────────────────────────────────────────────────────────

CATALOGO = [
    # ── D1 ──
    dict(id='dim1-ind1', dim=1, ordem=1, unidade='IES',
         nome='IES com plano estrategico de internacionalizacao vigente',
         fontes=['plano_acao_pei', 'diagnostico'], calc=_d1_pei,
         formula="conta IES distintas com plano_acao_pei.status in (aprovado, enviado); "
                 "meta = numero de IES da rede (documentos de diagnostico)"),
    dict(id='dim1-ind2', dim=1, ordem=2, unidade='docs',
         nome='Documentos normativos de internacionalizacao cadastrados',
         fontes=['diagnostico'], calc=_d1_normativos,
         formula="soma de len(diagnostico.governanca_institucional.normativos[]) sobre as IES "
                 "que tem o campo"),
    dict(id='dim1-ind3', dim=1, ordem=3, unidade='R$',
         nome='Orcamento proprio executado em acoes de internacionalizacao',
         fontes=['orcamento'], calc=_d1_orcamento_proprio,
         formula="soma(orcamento.executado) das linhas com fonte='contrapartida_ies' no "
                 "exercicio; meta = soma(aprovado) das mesmas linhas"),
    dict(id='dim1-ind4', dim=1, ordem=4, unidade='participacoes',
         nome='Participacao da gestao em foruns/redes internacionais (ano-base)',
         fontes=['mobilidade'], calc=_d1_gestao_em_foruns,
         formula="conta mobilidade do ano com tipo_missao='comite_gestor' ou "
                 "nivel_alocacao='comite_gestor'"),

    # ── D2 ──
    dict(id='dim2-ind1', dim=2, ordem=1, unidade='convenios',
         nome='Convenios internacionais ativos',
         fontes=['convenios'], calc=_d2_convenios_ativos,
         formula="conta convenios com status='ativo'"),
    dict(id='dim2-ind2', dim=2, ordem=2, unidade='paises',
         nome='Paises parceiros com acordos vigentes',
         fontes=['convenios'], calc=_d2_paises_parceiros,
         formula="paises distintos (normalizados) em convenios com status='ativo', "
                 "excluido o Brasil"),
    dict(id='dim2-ind3', dim=2, ordem=3, unidade='IES',
         nome='IES estrangeiras com cooperacao formalizada',
         fontes=['convenios'], calc=_d2_ies_estrangeiras,
         formula="parceiros distintos em convenios ativos fora do Brasil, chave = ror_id "
                 "(fallback: nome normalizado), excluido natureza_parceiro='setor_nao_academico'"),
    dict(id='dim2-ind4', dim=2, ordem=4, unidade='visitas',
         nome='Visitas institucionais internacionais recebidas (ano)',
         fontes=['mobilidade'], calc=_d2_visitas_recebidas,
         formula="conta mobilidade do ano com sentido='in' e modalidade='missao'"),
    dict(id='dim2-ind5', dim=2, ordem=5, unidade='eventos',
         nome='Eventos internacionais sediados pela rede (ano)',
         fontes=['curriculo_internacional'], calc=_d2_eventos_sediados,
         formula="conta curriculo_internacional registro='evento' com ano(data_inicio) = ano-base"),

    # ── D3 (espelho de /assets/js/d3d4-calc.js) ──
    dict(id='d3_1', dim=3, ordem=1, unidade='disciplinas/ano',
         nome='Disciplinas em lingua estrangeira',
         fontes=['curriculo_internacional'], calc=_d3_disciplinas_le,
         formula="disciplinas dos 4 periodos letivos mais recentes / 4 (FAQ Q26)"),
    dict(id='d3_2', dim=3, ordem=2, unidade='discentes/ano',
         nome='Discentes alcancados',
         fontes=['curriculo_internacional'], calc=_d3_discentes,
         formula="soma(discentes_matriculados) dos 4 periodos mais recentes / 4 (FAQ Q26)"),
    dict(id='d3_3', dim=3, ordem=3, unidade='idiomas',
         nome='Idiomas ofertados',
         fontes=['curriculo_internacional'], calc=_d3_idiomas,
         formula="idiomas distintos em registro='disciplina'"),
    dict(id='d3_4', dim=3, ordem=4, unidade='%',
         nome='PPGs com disciplina em lingua estrangeira',
         fontes=['curriculo_internacional', 'diagnostico'], calc=_d3_ppgs_cobertos,
         formula="PPGs distintos com disciplina / total de PPGs da rede x 100; meta = 100"),
    dict(id='d3_5', dim=3, ordem=5, unidade='cursos',
         nome='Cursos de capacitacao',
         fontes=['curriculo_internacional'], calc=_d3_cursos_capacitacao,
         formula="conta registro='curso' com status != 'planejado'"),
    dict(id='d3_6', dim=3, ordem=6, unidade='sim/nao',
         nome='Portugues para estrangeiros',
         fontes=['curriculo_internacional'], calc=_d3_portugues_estrangeiros,
         formula="1 se ha registro='curso' com tipo='portugues_estrangeiros'; meta = 1"),
    dict(id='d3_7', dim=3, ordem=7, unidade='cursos',
         nome='Cursos compartilhados na rede',
         fontes=['curriculo_internacional'], calc=_d3_compartilhados,
         formula="conta registro='curso' com compartilhado_rede=true"),

    # ── D4 (espelho de /assets/js/d3d4-calc.js) ──
    dict(id='d4_1', dim=4, ordem=1, unidade='eventos',
         nome='Eventos no campus',
         fontes=['curriculo_internacional'], calc=_d4_eventos,
         formula="conta registro='evento'"),
    dict(id='d4_2', dim=4, ordem=2, unidade='participantes',
         nome='Publico total',
         fontes=['curriculo_internacional'], calc=_d4_publico_total,
         formula="soma(publico_estimado) dos eventos"),
    dict(id='d4_3', dim=4, ordem=3, unidade='participantes',
         nome='Publico internacional',
         fontes=['curriculo_internacional'], calc=_d4_publico_internacional,
         formula="soma(publico_internacional) dos eventos"),
    dict(id='d4_4', dim=4, ordem=4, unidade='paises',
         nome='Paises representados',
         fontes=['curriculo_internacional'], calc=_d4_paises,
         formula="paises distintos em paises_representados[] dos eventos"),
    dict(id='d4_5', dim=4, ordem=5, unidade='tipos',
         nome='Diversidade de tipos de evento',
         fontes=['curriculo_internacional'], calc=_d4_tipos,
         formula="tipos distintos de evento"),
    dict(id='d4_6', dim=4, ordem=6, unidade='%',
         nome='Eventos multilingues',
         fontes=['curriculo_internacional'], calc=_d4_multilingues,
         formula="eventos com mais de 1 idioma / total de eventos x 100; meta = 100"),
    dict(id='d4_7', dim=4, ordem=7, unidade='%',
         nome='IES com eventos',
         fontes=['curriculo_internacional', 'diagnostico'], calc=_d4_ies_com_evento,
         formula="IES distintas com ao menos 1 evento / total de IES da rede x 100; meta = 100"),

    # ── D5 ──
    dict(id='dim5-ind1', dim=5, ordem=1, unidade='beneficiarios',
         nome='Beneficiarios em mobilidade de saida',
         fontes=['mobilidade'], calc=_mobilidade_por_sentido('out'),
         formula="beneficiario_id distintos em mobilidade do ano com sentido='out' "
                 "(sem o campo, conta documentos)"),
    dict(id='dim5-ind2', dim=5, ordem=2, unidade='beneficiarios',
         nome='Beneficiarios em mobilidade de entrada',
         fontes=['mobilidade'], calc=_mobilidade_por_sentido('in'),
         formula="beneficiario_id distintos em mobilidade do ano com sentido='in' "
                 "(sem o campo, conta documentos)"),
    dict(id='dim5-ind3', dim=5, ordem=3, unidade='R$',
         nome='Total investido em mobilidade',
         fontes=['mobilidade'], calc=_d5_investido,
         formula="soma(mobilidade.custo.total ou custos.valor_total) dos deslocamentos do ano"),
    dict(id='dim5-ind4', dim=5, ordem=4, unidade='docentes',
         nome='Docentes em missoes curtas no exterior (ano)',
         fontes=['mobilidade'], calc=_d5_docentes_missao_curta,
         formula="conta mobilidade do ano com sentido='out', vinculo='docente', "
                 "modalidade='missao' e 7 <= dias <= 20 (Anexo V)"),
    dict(id='dim5-ind5', dim=5, ordem=5, unidade='pos-docs',
         nome='Pos-docs estrangeiros recebidos (ano)',
         fontes=['mobilidade'], calc=_d5_posdocs_estrangeiros,
         formula="conta mobilidade do ano com sentido='in' e modalidade='pos_doutorado'"),

    # ── D6 ──
    dict(id='dim6-ind1', dim=6, ordem=1, unidade='publicacoes',
         nome='Publicacoes validadas com coautoria internacional',
         fontes=['producao_cientifica'], calc=_d6_coautoria_internacional,
         formula="conta producao_cientifica com status='validado' e coautoria='internacional'"),
    dict(id='dim6-ind2', dim=6, ordem=2, unidade='paises',
         nome='Paises representados na coautoria de publicacoes',
         fontes=['producao_cientifica'], calc=_d6_paises_coautoria,
         formula="paises distintos (exceto Brasil) extraidos do ultimo campo de cada bloco de "
                 "`affiliations` das publicacoes validadas"),

    # ── D7 ──
    dict(id='dim7-ind1', dim=7, ordem=1, unidade='parcerias',
         nome='Parcerias ativas com setor privado internacional',
         fontes=['setor_nao_academico'], calc=_d7_setor_privado,
         formula="conta setor_nao_academico com situacao='ativa', tipo_parceiro='empresa' e "
                 "pais fora do Brasil"),
    dict(id='dim7-ind2', dim=7, ordem=2, unidade='projetos',
         nome='Projetos com organismos multilaterais',
         fontes=['setor_nao_academico'], calc=_d7_organismos,
         formula="conta setor_nao_academico com situacao='ativa' e "
                 "tipo_parceiro='organismo_internacional'"),
    dict(id='dim7-ind3', dim=7, ordem=3, unidade='convenios',
         nome='Convenios com ONGs internacionais',
         fontes=['setor_nao_academico', 'convenios'], calc=_d7_ongs,
         formula="conta setor_nao_academico com situacao='ativa', "
                 "tipo_parceiro='sociedade_civil' e pais fora do Brasil"),
]

# Indicadores que NAO saem de dado nenhum que a rede tenha hoje. Ficam aqui,
# nomeados, para o levantamento nao virar "esqueceram desses". Entram por
# importar_dimensoes.py, que le esta lista para montar o modelo de planilha.
NAO_DERIVAVEIS = [
    dict(id='dim1-ind5', dim=1, ordem=5, unidade='sim/nao',
         nome='Comite permanente de internacionalizacao instituido',
         motivo='Nenhuma colecao registra a existencia do comite por IES. '
                'diagnostico.infraestrutura.unidade_ri e a unidade de Relacoes '
                'Internacionais — estrutura administrativa, nao comite deliberativo. '
                'Usa-lo seria trocar o indicador por um proxy sem avisar.'),
    dict(id='dim2-ind6', dim=2, ordem=6, unidade='posicao',
         nome='Posicao media em rankings internacionais (QS/THE)',
         motivo='Dado externo (QS, THE). Nenhuma colecao guarda posicao em ranking, '
                'e nao ha API publica gratuita para coletar.'),
    dict(id='dim6-ind3', dim=6, ordem=3, unidade='publicacoes',
         nome='Publicacoes em periodicos Q1/Q2 com coautoria internacional',
         motivo='Nao ha quartil em producao_cientifica — nem nos 45 campos do export '
                'Scopus, que trazem ISSN mas nao SJR. Depende de cruzar o ISSN com a '
                'base Scimago. E coletavel no futuro; hoje nao e derivavel.'),
    dict(id='dim6-ind4', dim=6, ordem=4, unidade='registros',
         nome='Patentes/registros com parceria internacional',
         motivo='propriedade_intelectual tem pais e orgao DO DEPOSITO, e titulares[] e '
                'lista de nomes sem pais nem instituicao. Da para contar deposito no '
                'exterior, que e outra coisa: patente depositada so no INPI com cotitular '
                'estrangeiro e parceria internacional e nao seria contada, e deposito no '
                'USPTO so com titulares brasileiros seria.'),
    dict(id='dim6-ind5', dim=6, ordem=5, unidade='producoes',
         nome='Producao tecnica com impacto internacional reconhecido',
         motivo='"Impacto reconhecido" e juizo de valor, nao campo. producao_cientifica '
                'tem tipo="tecnica", mas nada que ateste reconhecimento.'),
    dict(id='dim7-ind4', dim=7, ordem=4, unidade='contratos',
         nome='Contratos de transferencia de tecnologia internacional',
         motivo='propriedade_intelectual.licenciamento.parte e texto livre, sem pais nem '
                'CNPJ. Mesma lacuna do dim6-ind4: falta a nacionalidade da contraparte.'),
]

FONTES_USADAS = sorted({f for i in CATALOGO for f in i['fontes']})


# ─────────────────────────────────────────────────────────────────────────
# Leitura das fontes
# ─────────────────────────────────────────────────────────────────────────

def carregar_base(c):
    """
    Uma leitura por colecao-fonte, tudo em memoria. As colecoes desta rede sao
    de centenas de documentos, nao de milhoes.

    NOTA sobre --limite: agregacao com leitura parcial produz um numero errado
    que seria gravado como verdade. Por isso main() recusa --limite em vez de
    aceitar e mentir.
    """
    base = {}
    for nome in FONTES_USADAS:
        docs = []
        for d in c.col(nome).stream():
            if d.id.startswith('_'):
                continue
            docs.append(d.to_dict() or {})
        base[nome] = docs
        c.lidos += len(docs)
        print(f'  {contexto.caminho(nome):<44} {len(docs):>5} doc(s)')
    return base


# ─────────────────────────────────────────────────────────────────────────
# Gravacao
# ─────────────────────────────────────────────────────────────────────────

def gravar_indicador(c, item, medida, ctx):
    """
    Escreve um indicador. Devolve 'novo' | 'mudou' | 'igual' | 'sem_meta'.

    A escrita e um unico set(merge=True) com o diff mais os carimbos: assim
    rodar duas vezes seguidas nao muda o valor nem a data de atualizacao, mas
    `calculado_em` sempre avanca (e como se sabe que o coletor ainda esta vivo).
    """
    ref = c.col('dimensoes').document(item['id'])
    snap = ref.get()
    atual = (snap.to_dict() or {}) if snap.exists else {}

    tem_meta = snap.exists and _n(atual.get('meta')) > 0
    if medida.meta is None and not tem_meta:
        # Regra 1 do cabecalho: valor sem meta empurra a dimensao para 100%.
        return 'sem_meta'

    novo = {
        'dim': item['dim'],
        'nome': item['nome'],
        'unidade': item['unidade'],
        'tipo': 'auto',                       # a tela nao oferece formulario para 'auto'
        'valor': medida.valor,
        'origem': 'calculado',
        'formula': item['formula'],
        'fontes': [contexto.caminho(f, c.rede) for f in item['fontes']],
        'fonte_auto': 'Calculado de ' + ', '.join(item['fontes']),
        'periodo_referencia': str(ctx['ano']),
        'atualizado_por': NOME,
        'limitacao': medida.limitacao or '',
        # `observacao` e o campo que a tela mostra; com o cadastro manual extinto
        # ninguem mais escreve nele a mao, entao ele carrega a limitacao.
        'observacao': medida.limitacao or '',
    }
    if medida.meta is not None:
        novo['meta'] = medida.meta

    mudou = {k: v for k, v in novo.items() if k in CAMPOS_GERIDOS + ['meta'] and atual.get(k) != v}

    agora = datetime.now(timezone.utc).isoformat(timespec='seconds')
    carimbos = {'calculado_em': agora}
    valor_mudou = atual.get('valor') != medida.valor
    if valor_mudou:
        carimbos['valor_mudou_em'] = agora
        carimbos['atualizado_em'] = agora[:10]

    if not c.dry:
        ref.set(dict(mudou, **carimbos), merge=True)

    if not snap.exists:
        return 'novo'
    return 'mudou' if mudou else 'igual'


def gravar_baseline(c):
    """
    dimensoes_baseline e projecao pura de `diagnostico`: os 7 valores do
    diagnostico inicial por IES. Nao ha o que o cliente digite aqui — e o mesmo
    numero, na forma que a tela do radar consome.
    """
    docs = [(d.id, d.to_dict() or {}) for d in c.col('diagnostico').stream()
            if not d.id.startswith('_')]
    if not docs:
        return 0

    n = 0
    for doc_id, d in docs:
        base = _lista(d.get('base'))
        if len(base) < 7:
            continue
        sigla = _s(d.get('sigla')) or doc_id
        ref = c.col('dimensoes_baseline').document(sigla)
        snap = ref.get()
        atual = (snap.to_dict() or {}) if snap.exists else {}
        novo = {
            'ies': sigla,
            'label': sigla,
            'vals': [max(0, min(100, int(_n(v)))) for v in base[:7]],
            'ordem': int(_n(d.get('ordem'))),
            'origem': 'calculado',
            'formula': 'projecao de diagnostico.base[7] da mesma IES',
            'fontes': [contexto.caminho('diagnostico', c.rede)],
        }
        mudou = {k: v for k, v in novo.items() if atual.get(k) != v}
        if not c.dry:
            ref.set(dict(mudou,
                         calculado_em=datetime.now(timezone.utc).isoformat(timespec='seconds')),
                    merge=True)
        if mudou:
            n += 1
    return n


# ─────────────────────────────────────────────────────────────────────────

def explicar():
    print(f'\n{len(CATALOGO)} indicador(es) derivavel(is):\n')
    for i in sorted(CATALOGO, key=lambda x: (x['dim'], x['ordem'])):
        print(f'  D{i["dim"]} {i["id"]:<12} {i["nome"][:58]}')
        print(f'       fontes: {", ".join(i["fontes"])}')
        print(f'       {i["formula"]}\n')
    print(f'{len(NAO_DERIVAVEIS)} indicador(es) NAO derivavel(is) — entram por importacao:\n')
    for i in sorted(NAO_DERIVAVEIS, key=lambda x: (x['dim'], x['ordem'])):
        print(f'  D{i["dim"]} {i["id"]:<12} {i["nome"][:58]}')
        print(f'       {i["motivo"]}\n')
    return 0


def main():
    if '--explicar' in sys.argv:
        return explicar()

    c = Coletor(NOME, 'Calcula os indicadores derivaveis das 7 dimensoes (Anexo III)',
                extra_args=[('--ano', dict(type=int,
                                           help='ano-base dos indicadores anuais '
                                                '(default: ano corrente)')),
                            ('--explicar', dict(action='store_true',
                                                help='mostra o catalogo e sai'))])

    if c.limite:
        print('\n[ERRO] --limite nao vale aqui: indicador e agregacao, e leitura parcial '
              'gravaria um numero errado como verdade.')
        return 2

    ctx = {'ano': c.args.ano or datetime.now().year}
    print(f'\nano-base dos indicadores anuais: {ctx["ano"]}\n')

    base = carregar_base(c)

    novos = mudaram = iguais = sem_meta = nao_calculados = 0
    aguardando_meta = []
    sem_fonte = []
    print()

    for item in sorted(CATALOGO, key=lambda x: (x['dim'], x['ordem'])):
        try:
            medida = item['calc'](base, ctx)
        except Exception as e:                       # noqa: BLE001 — um indicador
            c.erro(f'{item["id"]}: {e}')             # quebrado nao derruba os outros
            continue

        if medida is None:
            nao_calculados += 1
            sem_fonte.append(item['id'])
            print(f'  -   {item["id"]:<12} sem dado na fonte — nao gravado')
            continue

        estado = gravar_indicador(c, item, medida, ctx)
        if estado == 'sem_meta':
            sem_meta += 1
            aguardando_meta.append(item['id'])
            print(f'  !   {item["id"]:<12} valor={medida.valor} — SEM META, nao gravado')
            continue

        marca = {'novo': '+', 'mudou': '~', 'igual': '='}[estado]
        if estado == 'novo':
            novos += 1
            c.escritos += 1
        elif estado == 'mudou':
            mudaram += 1
            c.escritos += 1
        else:
            iguais += 1
            c.inalterados += 1
        alerta = '  [!]' if medida.limitacao else ''
        print(f'  {marca}   {item["id"]:<12} {medida.valor}{alerta}')

    baselines = gravar_baseline(c)
    if baselines:
        print(f'\n  dimensoes_baseline: {baselines} IES atualizada(s)')

    # Documento de controle. Prefixo '_' — a tela ignora (db.js:150) e os
    # coletores tambem. E aqui que se ve o que ficou de fora e por que.
    if not c.dry:
        c.col('dimensoes').document('_calculo').set({
            'quando': datetime.now(timezone.utc).isoformat(timespec='seconds'),
            'ano_base': ctx['ano'],
            'derivaveis': len(CATALOGO),
            'gravados': novos + mudaram + iguais,
            'aguardando_meta': aguardando_meta,
            'sem_dado_na_fonte': sem_fonte,
            'nao_derivaveis': [{'id': i['id'], 'nome': i['nome'], 'motivo': i['motivo']}
                               for i in NAO_DERIVAVEIS],
            'fontes': {f: len(base[f]) for f in FONTES_USADAS},
        }, merge=True)

    print(f'\n  {novos} novo(s) · {mudaram} atualizado(s) · {iguais} sem mudanca · '
          f'{sem_meta} sem meta · {nao_calculados} sem dado na fonte')
    if aguardando_meta:
        print('\n  Aguardando meta (rode importar_dimensoes.py --modelo e preencha):')
        print(f'    {", ".join(aguardando_meta)}')

    return c.encerrar()


if __name__ == '__main__':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except (AttributeError, OSError):
        pass
    sys.exit(main())
