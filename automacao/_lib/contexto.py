# -*- coding: utf-8 -*-
"""
contexto.py — Firestore, rede corrente e resolucao de caminho de colecao.

TODO COLETOR PASSA POR AQUI. Nenhum script escreve o nome da colecao
literalmente: usa `col('beneficiarios')`. Isso existe por um motivo — hoje o
sistema atende uma rede so (GAIA) e as colecoes sao planas (`cgt_beneficiarios`),
mas a intencao e atender varias redes. Quando a migracao acontecer, muda-se
`_caminho()` aqui e nenhum coletor precisa ser tocado.

Layouts suportados:

  plano       cgt_<colecao>                          (hoje)
  por_rede    redes/<rede>/<colecao>                 (multi-rede)

Controlado por CGT_LAYOUT no .env. Aqui o default e 'por_rede': este banco
nasceu vazio na separacao do produto e nunca teve o layout plano, entao nao ha
o que preservar. `cgt_*` continua existindo, mas so para o que e conhecimento
da plataforma e nao pertence a cliente nenhum — cambio, coletores, ROR.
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
# Toda execucao acontece no contexto de UMA rede. O default vem do .env; cada
# script aceita --rede para sobrescrever, e o orquestrador itera as redes.
REDE = os.getenv('CGT_REDE', 'gaia')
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
    """Troca a rede corrente. Chamado pelo parser de --rede e pelo orquestrador."""
    global REDE
    if rede:
        REDE = rede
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
