# -*- coding: utf-8 -*-
"""
coletor.py — infraestrutura comum dos coletores.

Traz o que todo coletor precisa e ninguem quer reescrever:

  Coletor      contexto de execucao: --rede, --dry-run, --limite, log,
               contadores, resumo final e gravacao do estado no Firestore
  http_json    GET com retry, backoff, timeout e User-Agent identificado
  gravar       escrita idempotente: so escreve o que mudou, e nunca apaga
               campo preenchido a mao

Regra que vale para todos: coletor NUNCA sobrescreve dado curado por humano.
Cada script declara os campos que gerencia; o resto do documento fica intacto.
"""

import argparse
import json
import os
import sys
import time
import unicodedata
from datetime import datetime, timezone

import requests

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from _lib import contexto  # noqa: E402

# Identifica a origem das requisicoes — varias APIs pedem isso e algumas
# (Crossref, Unpaywall, OpenAlex) dao prioridade a quem se identifica.
CONTATO = os.getenv('CGT_CONTATO_EMAIL', 'edimardantas@ufg.br')
USER_AGENT = f'CAPES-Global-UFG/1.0 (mailto:{CONTATO})'

_sessao = None


def sessao():
    global _sessao
    if _sessao is None:
        _sessao = requests.Session()
        _sessao.headers.update({'User-Agent': USER_AGENT, 'Accept': 'application/json'})
    return _sessao


def http_json(url, params=None, tentativas=3, timeout=30, pausa=0.34):
    """
    GET que devolve JSON, com retry em erro transitorio.

    `pausa` respeita o rate limit das APIs publicas (OpenAlex e Crossref pedem
    ~3 req/s para quem se identifica). Devolve None em 404 — ausencia e
    resposta valida, nao erro.
    """
    ultimo = None
    for t in range(tentativas):
        try:
            r = sessao().get(url, params=params, timeout=timeout)
            if r.status_code == 404:
                return None
            if r.status_code == 429 or r.status_code >= 500:
                espera = (2 ** t) * 2
                time.sleep(espera)
                ultimo = f'HTTP {r.status_code}'
                continue
            r.raise_for_status()
            time.sleep(pausa)
            return r.json()
        except requests.RequestException as e:
            ultimo = str(e)
            time.sleep((2 ** t) * 2)
    raise RuntimeError(f'falha apos {tentativas} tentativas: {url} — {ultimo}')


def sem_acento(s):
    return unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode()


def norm_doi(doi):
    """DOI canonico: minusculo, sem prefixo de URL. E a chave de casamento."""
    if not doi:
        return ''
    d = str(doi).strip().lower()
    for p in ('https://doi.org/', 'http://doi.org/', 'doi:'):
        if d.startswith(p):
            d = d[len(p):]
    return d.strip()


class Coletor:
    """
    Contexto de uma execucao. Uso:

        c = Coletor('producao_openalex', 'Enriquece publicacoes via OpenAlex')
        for doc in c.docs('producao_cientifica'):
            ...
            c.gravar(ref, {...}, campos_geridos=[...])
        c.encerrar()
    """

    def __init__(self, nome, descricao, extra_args=None):
        self.nome = nome
        self.descricao = descricao
        p = argparse.ArgumentParser(description=descricao)
        p.add_argument('--rede', help='rede a processar (default: CGT_REDE do .env)')
        p.add_argument('--dry-run', action='store_true', help='nao grava nada')
        p.add_argument('--limite', type=int, help='processa no maximo N documentos')
        p.add_argument('--forcar', action='store_true',
                       help='reprocessa tambem o que ja foi coletado antes')
        for a, kw in (extra_args or []):
            p.add_argument(a, **kw)
        self.args = p.parse_args()

        self.rede = contexto.definir_rede(self.args.rede)
        self.dry = self.args.dry_run
        self.limite = self.args.limite
        self.forcar = self.args.forcar

        self.inicio = time.time()
        self.lidos = self.escritos = self.inalterados = self.erros = 0
        self.avisos = []

        print(f'\n{"=" * 66}')
        print(f'{nome}  ·  rede={self.rede}  ·  layout={contexto.LAYOUT}'
              f'{"  ·  DRY-RUN" if self.dry else ""}')
        print(f'{descricao}')
        print('=' * 66)

    # ── leitura ──
    def col(self, nome):
        return contexto.col(nome, self.rede)

    def docs(self, nome, onde=None):
        """Itera documentos da colecao, ignorando o sentinela `_schema`."""
        ref = self.col(nome)
        if onde:
            for campo, op, val in onde:
                ref = ref.where(campo, op, val)
        n = 0
        for d in ref.stream():
            if d.id.startswith('_'):
                continue
            if self.limite and n >= self.limite:
                break
            n += 1
            self.lidos += 1
            yield d

    # ── escrita ──
    def gravar(self, ref, dados, campos_geridos=None, atual=None):
        """
        Grava so o que mudou, e so nos campos que este coletor gerencia.

        `campos_geridos` protege o dado humano: um campo fora da lista nunca e
        tocado, mesmo que venha em `dados`. Sem a lista, todos os campos de
        `dados` sao considerados geridos.
        """
        geridos = set(campos_geridos or dados.keys())
        patch = {k: v for k, v in dados.items() if k in geridos and v not in (None, '', [], {})}
        if not patch:
            self.inalterados += 1
            return False

        if atual is None:
            snap = ref.get()
            atual = (snap.to_dict() or {}) if snap.exists else {}

        mudou = {k: v for k, v in patch.items() if atual.get(k) != v}
        if not mudou:
            self.inalterados += 1
            return False

        mudou['coletado_em'] = datetime.now(timezone.utc).isoformat(timespec='seconds')
        mudou['coletado_por'] = self.nome

        if not self.dry:
            ref.set(mudou, merge=True)
        self.escritos += 1
        return True

    def aviso(self, msg):
        self.avisos.append(msg)
        print(f'  [!] {msg}')

    def erro(self, msg):
        self.erros += 1
        print(f'  [ERRO] {msg}')

    # ── encerramento ──
    def encerrar(self):
        dur = time.time() - self.inicio
        print(f'\n{"-" * 66}')
        print(f'lidos {self.lidos} · gravados {self.escritos} · '
              f'sem mudanca {self.inalterados} · erros {self.erros} · {dur:.1f}s')
        if self.avisos:
            print(f'avisos: {len(self.avisos)}')
        if self.dry:
            print('[dry-run] nada foi gravado')

        # Estado da ultima execucao — alimenta o painel de status e permite ao
        # orquestrador saber se um coletor parou de rodar.
        if not self.dry:
            try:
                contexto.col('coletores').document(self.nome).set({
                    'nome': self.nome,
                    'descricao': self.descricao,
                    'rede': self.rede,
                    'ultima_execucao': datetime.now(timezone.utc).isoformat(timespec='seconds'),
                    'duracao_s': round(dur, 1),
                    'lidos': self.lidos,
                    'escritos': self.escritos,
                    'erros': self.erros,
                    'avisos': self.avisos[:20],
                    'ok': self.erros == 0,
                }, merge=True)
            except Exception as e:
                print(f'  [!] nao consegui gravar o estado: {e}')

        return 1 if self.erros else 0
