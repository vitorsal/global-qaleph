# -*- coding: utf-8 -*-
"""
dados_rede.py — O que a Rede ainda não cadastrou.

Equivalente a lembrarDadosDaRede (onSchedule) em notificarCadastros.ts.
Horário: quarta-feira 09:00 BRT (12:00 UTC).

Percorre a ordem de implantação — cada etapa depende da anterior — e
avisa onde a Rede parou. Depois que a fundação fecha, varre as 7 dimensões
do Anexo III em busca das que não têm nenhum registro.
"""

import logging

from sqlalchemy import text

from automacao.core.database import SessionLocal
from automacao.tasks.lib.contexto_db import redes_ativas
from automacao.services.notificacao_service import (
    AlvoNotificacao, Mensagem, notificar, get_rede_info,
)
from automacao.services.email_templates import (
    destaque, grade, lista, paragrafo, url_modulo,
)

logger = logging.getLogger(__name__)

ETAPAS = [
    {"colecao": "diagnostico", "rotulo": "As IES da Rede", "onde": "diagnostico",
     "porque": "cada instituição precisa existir antes de ter gente, orçamento ou bolsa"},
    {"colecao": "orcamento", "rotulo": "O orçamento aprovado", "onde": "orcamento",
     "porque": "é o que a execução compara contra o aprovado, por exercício e rubrica"},
    {"colecao": "temas", "rotulo": "Os temas estratégicos", "onde": "plano-acao",
     "porque": "sem tema não há o que coordenar, e o Plano de Ação é o que a CAPES avalia"},
    {"colecao": "planos", "rotulo": "As ações do plano de ação", "onde": "plano-acao",
     "porque": "é contra os indicadores das ações que a regra dos 80% se mede",
     "depende": "temas"},
    {"colecao": "projetos", "rotulo": "Os projetos", "onde": "plano-acao",
     "porque": "o projeto vive dentro do tema, e é ele que recebe bolsa e missão",
     "depende": "temas"},
    {"colecao": "termos", "rotulo": "O termo de outorga", "onde": "instrumentos",
     "porque": "a data de assinatura é o que faz o sistema calcular TODOS os prazos"},
    {"colecao": "reunioes", "rotulo": "A ata da primeira reunião do Comitê Gestor",
     "onde": "instrumentos",
     "porque": "é o que comprova o início das atividades da Rede"},
    {"colecao": "comunicacao_ppgs", "rotulo": "As páginas dos PPGs",
     "onde": "dimensoes/cooperacao",
     "porque": "o indicador de internacionalização conta página traduzida"},
    {"colecao": "dimensoes_baseline", "rotulo": "A linha de base dos indicadores",
     "onde": "dimensoes",
     "porque": "sem o ponto de partida não há como medir evolução na avaliação"},
]

FUNDACAO = {"diagnostico", "orcamento", "temas", "planos", "projetos", "termos"}

DIMENSOES_ANEXO3 = [
    {"num": 1, "slug": "governanca", "nome": "Governança e compromisso institucional",
     "blocos": [
         {"colecao": "governanca_ies"}, {"colecao": "governanca"},
         {"colecao": "plano_acao_pei"}, {"colecao": "riscos"},
     ]},
    {"num": 2, "slug": "cooperacao", "nome": "Cooperação e visibilidade internacional",
     "blocos": [
         {"colecao": "convenios"}, {"colecao": "cotutelas"},
         {"colecao": "projetos_cooperacao"},
     ]},
    {"num": 3, "slug": "curriculo", "nome": "Internacionalização do currículo (IoC)",
     "blocos": [
         {"colecao": "comunicacao_ppgs"},
         {"colecao": "curriculo_internacional", "filtro": {"campo": "registro", "valor": "disciplina"}},
         {"colecao": "curriculo_internacional", "filtro": {"campo": "registro", "valor": "curso"}},
     ]},
    {"num": 4, "slug": "casa", "nome": "Internacionalização em casa",
     "blocos": [
         {"colecao": "curriculo_internacional", "filtro": {"campo": "registro", "valor": "evento"}},
         {"colecao": "curriculo_internacional", "filtro": {"campo": "registro", "valor": "acolhimento"}},
         {"colecao": "presencas_internacionais"},
     ]},
    {"num": 5, "slug": "mobilidade", "nome": "Mobilidade acadêmica internacional",
     "blocos": [
         {"colecao": "mobilidade"}, {"colecao": "bolsas"},
         {"colecao": "editais_internos"}, {"colecao": "afastamentos"},
     ]},
    {"num": 6, "slug": "producao", "nome": "Produção intelectual internacionalizada",
     "blocos": [
         {"colecao": "producao_cientifica"}, {"colecao": "propriedade_intelectual"},
     ]},
    {"num": 7, "slug": "setor-nao-academico", "nome": "Ações com setor não acadêmico",
     "blocos": [
         {"colecao": "setor_nao_academico"},
     ]},
]


def _tipo_registro(d: dict) -> str:
    r = str(d.get("registro") or "").strip().lower()
    if r:
        return r
    if isinstance(d.get("ppgs"), list):
        return "ies"
    if d.get("ppg") is not None or d.get("discentes_matriculados") is not None:
        return "disciplina"
    if d.get("publico_estimado") is not None or d.get("data_inicio"):
        return "evento"
    if d.get("vagas") is not None or d.get("publico_alvo"):
        return "curso"
    return ""


def _bloco_casa(d: dict, filtro: dict | None) -> bool:
    if not filtro:
        return True
    if filtro["campo"] == "registro":
        return _tipo_registro(d) == filtro["valor"]
    return str(d.get(filtro["campo"]) or "") == filtro["valor"]


def _colecao_tem_registro(db, rede: str, colecao: str) -> bool:
    try:
        rows = db.execute(
            text(
                "SELECT doc_id FROM colecoes_documentos "
                "WHERE rede_id = :r AND colecao = :c LIMIT 2"
            ),
            {"r": rede, "c": colecao},
        ).fetchall()
        return any(not r[0].startswith("_") for r in rows)
    except Exception:
        return True


def _bloco_tem_registro(db, rede: str, bloco: dict, cache: dict) -> bool:
    colecao = bloco["colecao"]
    filtro = bloco.get("filtro")
    try:
        if not filtro:
            return _colecao_tem_registro(db, rede, colecao)
        if colecao not in cache:
            rows = db.execute(
                text(
                    "SELECT dados FROM colecoes_documentos "
                    "WHERE rede_id = :r AND colecao = :c "
                    "AND doc_id NOT LIKE '\\_%'"
                ),
                {"r": rede, "c": colecao},
            ).fetchall()
            cache[colecao] = [r[0] for r in rows if isinstance(r[0], dict)]
        return any(_bloco_casa(d, filtro) for d in cache[colecao])
    except Exception:
        return True


def _dimensoes_vazias(db, rede: str) -> list[dict]:
    cache: dict[str, list[dict]] = {}
    vazias = []
    for d in DIMENSOES_ANEXO3:
        achados = [_bloco_tem_registro(db, rede, b, cache) for b in d["blocos"]]
        if not any(achados):
            vazias.append(d)
    return vazias


def executar():
    """Entry point chamado pelo scheduler."""
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())

                tem: dict[str, bool] = {}
                for e in ETAPAS:
                    tem[e["colecao"]] = _colecao_tem_registro(db, rede, e["colecao"])

                faltando = [
                    e for e in ETAPAS
                    if not tem[e["colecao"]] and (not e.get("depende") or tem.get(e["depende"], False))
                ]
                bloqueadas = [
                    e for e in ETAPAS
                    if not tem[e["colecao"]] and e.get("depende") and not tem.get(e["depende"], False)
                ]

                implantada = all(tem.get(c, False) for c in FUNDACAO)
                sem_dimensao = _dimensoes_vazias(db, rede) if implantada else []

                if not faltando and not sem_dimensao:
                    continue

                total = len(faltando) + len(sem_dimensao)
                destino = (
                    faltando[0]["onde"] if faltando
                    else f"dimensoes/{sem_dimensao[0]['slug']}"
                )

                corpo = ""
                if faltando:
                    corpo += (
                        paragrafo(
                            "Estes itens ainda não têm nenhum registro na Rede. A ordem "
                            "abaixo é a que funciona: cada um depende do anterior."
                        )
                        + grade(
                            ["O que falta", "Onde", "Por que importa"],
                            [[e["rotulo"], e["onde"], e["porque"]] for e in faltando],
                        )
                    )
                if bloqueadas:
                    corpo += destaque(
                        "Depois destes",
                        lista([
                            {"rotulo": e["rotulo"], "detalhe": f"espera {e['depende']}"}
                            for e in bloqueadas
                        ]),
                        "aviso",
                    )
                if sem_dimensao:
                    titulo_dim = (
                        "Nenhuma das sete dimensões tem registro"
                        if len(sem_dimensao) == len(DIMENSOES_ANEXO3)
                        else f"{len(sem_dimensao)} das sete dimensões sem registro"
                    )
                    corpo += destaque(
                        titulo_dim,
                        lista([
                            {"rotulo": f"Dimensão {d['num']} — {d['nome']}",
                             "detalhe": url_modulo(rede, f"dimensoes/{d['slug']}")}
                            for d in sem_dimensao
                        ]),
                        "aviso",
                    )
                    corpo += paragrafo(
                        "Dimensão sem nenhum registro é uma frente inteira do "
                        "Anexo III sem nada a declarar, e a avaliação da CAPES lê "
                        "dimensão por dimensão — não o total da Rede."
                    )
                corpo += paragrafo(
                    "Este aviso para de chegar sozinho, item a item, conforme a "
                    "Rede cadastra."
                )

                notificar(
                    db,
                    AlvoNotificacao(rede=rede, papeis=["comite_administrativo", "comite_gestor"]),
                    Mensagem(
                        tipo="dados_faltando",
                        titulo="O que a Rede ainda não cadastrou",
                        assunto=f"{total} item(ns) pendente(s) — Rede {sigla}",
                        resumo=f"{total} item(ns) da implantação ainda não foram cadastrados.",
                        corpo_html=corpo,
                        link=url_modulo(rede, destino),
                    ),
                )
                logger.info(
                    "[dados-rede] %s: %d etapa(s) e %d dimensao(oes) sem registro",
                    rede, len(faltando), len(sem_dimensao),
                )
            except Exception:
                logger.error("[dados-rede] falha em %s", rede, exc_info=True)
    finally:
        db.close()
