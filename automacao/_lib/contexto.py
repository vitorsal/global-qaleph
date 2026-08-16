# -*- coding: utf-8 -*-
"""
contexto.py — Firestore, rede corrente e resolucao de caminho de colecao.

TODO COLETOR PASSA POR AQUI. Nenhum script escreve literalmente o nome de uma
colecao de cliente: usa `col('beneficiarios')`. Este e o unico arquivo que sabe
onde o dado mora — trocar o layout e mexer nas quatro funcoes que olham LAYOUT
(`col`, `caminho`, `redes_ativas`, `config_rede`), sem tocar em coletor nenhum.

Layouts suportados:

  por_rede    redes/<rede>/<colecao>      DEFAULT, e o unico em uso
  plano       cgt_<colecao> na raiz       legado do portal de origem

CGT_LAYOUT escolhe, e a escolha certa e uma so. `plano` nunca existiu NESTE
banco: ele nasceu vazio na separacao do produto. E o `firestore.rules` so
autoriza caminho sob `redes/{rede}/` — rodar com CGT_LAYOUT=plano faz todo
coletor depositar dado de cliente em `cgt_<colecao>` na raiz, fora da subarvore
da rede, fora do alcance de qualquer regra e invisivel para as telas, que leem
`redes/{rede}/`. Nao e configuracao alternativa, e defeito. O codigo continua
sabendo ler o layout antigo porque remove-lo seria mexer em `col()` sem
necessidade, nao porque haja dado esperando la.

Um aviso que o .env.example nao deixa claro: em `por_rede` NADA que passe por
`col()` fica fora da rede — `col('cambio')` grava em `redes/<rede>/cambio` e
`col('coletores')` em `redes/<rede>/coletores`. CGT_PREFIXO so define o nome no
layout `plano`; aqui ele apenas remove um `cgt_` passado por engano. O que e de
fato conhecimento da plataforma nao passa por aqui: `receitas_scraping` e
`plataforma_fila_receitas` sao escritas direto por `_lib/receitas.py` e
`ppgs_urls.py`.

CREDENCIAL — hoje isto e um bloqueio conhecido, nao um passo esquecido.
`db()` inicializa o Admin SDK com `credentials.Certificate(...)`, ou seja,
exige um ARQUIVO de chave de conta de servico. A organizacao qaleph.com bloqueia
a criacao dessas chaves (constraints/iam.disableServiceAccountKeyCreation), e
`gcloud auth application-default login` — o caminho que
`functions/ferramentas/bootstrap-plataforma.js` ja usa — nao ajuda enquanto
`_chave()` nao aceitar ApplicationDefault. Quem for rodar os coletores contra
`global-qaleph` fecha essa lacuna primeiro.
"""

import os
import sys

import firebase_admin
from firebase_admin import credentials, firestore

# Um nivel, nao dois: no repo da UFG estes scripts moravam em
# `automacao/capes-global/`, e a raiz era a pasta `automacao/` acima deles. Aqui
# a arvore foi achatada para `automacao/`, entao subir dois niveis cairia na
# raiz do repositorio — e o `.env` e a chave de servico passariam a ser
# procurados no lugar errado, em silencio.
RAIZ_AUTOMACAO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if RAIZ_AUTOMACAO not in sys.path:
    sys.path.insert(0, RAIZ_AUTOMACAO)

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(RAIZ_AUTOMACAO, '.env'))
except ImportError:
    pass

# ── Rede corrente ─────────────────────────────────────────────────────────
# Toda execucao acontece no contexto de UMA rede. Ela vem do .env; cada script
# aceita --rede para sobrescrever, e o orquestrador itera as redes ativas.
#
# SEM NOME DE REDE EMBUTIDO, de proposito. Ate a separacao do produto isto era
# `os.getenv('CGT_REDE', 'gaia')`, e o resultado era o pior tipo de erro: um
# coletor rodado sem --rede e sem .env gravava dentro do cliente `gaia` em
# silencio, terminando com codigo 0. Cada rede e um cliente diferente; escolher
# um por omissao e escrever no cliente errado sem que ninguem perceba.
#
# Vazio, nada e escrito em cliente nenhum: `col()` monta `redes//<colecao>` — o
# SDK aceita montar, mas o Firestore recusa a operacao com INVALID_ARGUMENT na
# primeira leitura ou escrita. Antes disso o banner que todo coletor imprime ja
# mostra `rede=` em branco, e `caminho()` aparece no log com a barra dupla.
# Falhar alto custa um segundo; dado no cliente errado custa a confianca no
# sistema.
REDE = os.getenv('CGT_REDE', '')
LAYOUT = os.getenv('CGT_LAYOUT', 'por_rede')
PREFIXO = os.getenv('CGT_PREFIXO', 'cgt_')

_db = None


def _chave():
    for c in (os.getenv('GOOGLE_APPLICATION_CREDENTIALS'),
              os.getenv('CHAVE_JSON'),
              os.path.join(RAIZ_AUTOMACAO, '.secrets', 'chave.json')):
        if c and os.path.exists(c):
            return os.path.abspath(c)
    raise RuntimeError(
        'Service account nao encontrada. Defina CHAVE_JSON no automacao/.env '
        'ou coloque o arquivo em automacao/.secrets/chave.json'
    )


def db():
    """Cliente Firestore, inicializado uma vez por processo."""
    global _db
    if _db is None:
        if not firebase_admin._apps:
            firebase_admin.initialize_app(credentials.Certificate(_chave()))
        _db = firestore.client()
    return _db


def definir_rede(rede):
    """
    Troca a rede corrente. Chamado pelo parser de --rede e pelo orquestrador.

    Falha aqui, e nao la' na frente. Sem rede definida o `col()` monta
    `redes//<colecao>` e o Firestore recusa com INVALID_ARGUMENT — mas so' na
    primeira operacao, com uma mensagem que nao diz o que faltou, depois de o
    coletor ja' ter baixado tudo. Um segundo de execucao contra uma mensagem
    que aponta o problema: nao ha' o que pesar.
    """
    global REDE
    if rede:
        REDE = rede
    if not REDE:
        raise SystemExit(
            'Nenhuma rede definida. Passe --rede <nome> ou defina CGT_REDE no .env.\n'
            'Nao ha default de proposito: o default era `gaia`, e um coletor '
            'rodado sem --rede gravava dentro desse cliente sem ninguem perceber.'
        )
    return REDE


def col(nome, rede=None):
    """
    Referencia da colecao `nome` na rede corrente.

    Use SEMPRE isto, nunca db().collection('cgt_x') direto — e o unico ponto
    que sabe onde os dados moram.
    """
    r = rede or REDE
    limpo = nome[len(PREFIXO):] if nome.startswith(PREFIXO) else nome
    if LAYOUT == 'por_rede':
        return db().collection('redes').document(r).collection(limpo)
    return db().collection(PREFIXO + limpo)


def caminho(nome, rede=None):
    """Caminho legivel da colecao — so para log e mensagem de erro."""
    r = rede or REDE
    limpo = nome[len(PREFIXO):] if nome.startswith(PREFIXO) else nome
    return f'redes/{r}/{limpo}' if LAYOUT == 'por_rede' else f'{PREFIXO}{limpo}'


def redes_ativas():
    """
    Redes que o orquestrador deve percorrer.

    No layout 'por_rede' vem dos documentos de `redes/`; no plano e so a rede
    do .env, porque nao ha como separar.

    Atencao ao `or [REDE]` do fim: com `redes/` vazia — projeto novo, antes da
    primeira `criarRede` — a lista volta com a rede do .env, que por default e
    ''. O laco do orquestrador entao roda uma volta na rede vazia e cada coletor
    falha na primeira consulta. E o resultado certo (falhar alto, ver o bloco de
    REDE acima), mas o erro aponta para credencial e a causa e outra: nao ha
    rede nenhuma criada ainda.
    """
    if LAYOUT != 'por_rede':
        return [REDE]
    docs = db().collection('redes').stream()
    ativas = []
    for d in docs:
        dados = d.to_dict() or {}
        if dados.get('ativa', True):
            ativas.append(d.id)
    return ativas or [REDE]


def config_rede(rede=None):
    """Documento de configuracao da rede (nome, sigla, IES, modulos)."""
    r = rede or REDE
    if LAYOUT == 'por_rede':
        snap = db().collection('redes').document(r).get()
        return (snap.to_dict() or {}) if snap.exists else {}
    snap = col('painel').document('config').get()
    return (snap.to_dict() or {}) if snap.exists else {}
