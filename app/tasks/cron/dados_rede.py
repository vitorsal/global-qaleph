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

from app.core.database import SessionLocal
from app.services.email_templates import (
    destaque,
    grade,
    lista,
    paragrafo,
    url_modulo,
)
from app.services.notificacao_service import (
    AlvoNotificacao,
    Mensagem,
    get_rede_info,
    notificar,
)
from app.tasks.lib.contexto_db import redes_ativas


logger = logging.getLogger(__name__)

ETAPAS = [
    {
        "colecao": "diagnostico",
        "rotulo": "As IES da Rede",
        "onde": "diagnostico",
        "porque": "cada instituição precisa existir antes de ter gente, orçamento ou bolsa",
    },
    {
        "colecao": "orcamento",
        "rotulo": "O orçamento aprovado",
        "onde": "orcamento",
        "porque": "é o que a execução compara contra o aprovado, por exercício e rubrica",
    },
    {
        "colecao": "temas",
        "rotulo": "Os temas estratégicos",
        "onde": "plano-acao",
        "porque": "sem tema não há o que coordenar, e o Plano de Ação é o que a CAPES avalia",
    },
    {
        "colecao": "planos",
        "rotulo": "As ações do plano de ação",
        "onde": "plano-acao",
        "porque": "é contra os indicadores das ações que a regra dos 80% se mede",
        "depende": "temas",
    },
    {
        "colecao": "projetos",
        "rotulo": "Os projetos",
        "onde": "plano-acao",
        "porque": "o projeto vive dentro do tema, e é ele que recebe bolsa e missão",
        "depende": "temas",
    },
    {
        "colecao": "termos",
        "rotulo": "O termo de outorga",
        "onde": "instrumentos",
        "porque": "a data de assinatura é o que faz o sistema calcular TODOS os prazos",
    },
    {
        "colecao": "reunioes",
        "rotulo": "A ata da primeira reunião do Comitê Gestor",
        "onde": "dimensoes/governanca",
        "porque": "é o que comprova o início das atividades da Rede",
    },
    {
        "colecao": "comunicacao_ppgs",
        "rotulo": "As páginas dos PPGs",
        "onde": "dimensoes/cooperacao",
        "porque": "o indicador de internacionalização conta página traduzida",
    },
    {
        "colecao": "dimensoes_baseline",
        "rotulo": "A linha de base dos indicadores",
        "onde": "diagnostico",
        "porque": "sem o ponto de partida não há como medir evolução na avaliação",
    },
]

FUNDACAO = {"diagnostico", "orcamento", "temas", "planos", "projetos", "termos"}

# Cada coleção lógica e a tabela relacional que guarda os seus registros.
TABELA_DA_COLECAO = {
    "diagnostico": "diagnostico_ies",
    "orcamento": "orcamento",
    "temas": "tema",
    "planos": "plano_acao",
    "projetos": "projeto",
    "termos": "termos",
    "reunioes": "reunioes",
    "comunicacao_ppgs": "comunicacao_ppgs",
    "dimensoes_baseline": "dimensao_baseline_item",
    "governanca_ies": "governanca_ies",
    "governanca": "plano_governanca",
    "plano_acao_pei": "plano_acao_pei",
    "riscos": "riscos",
    "convenios": "acordos_cooperacao",
    "cotutelas": "cotutelas_dupla_titulacao",
    "projetos_cooperacao": "projetos_cooperacao_academica",
    "disciplinas_ioc": "disciplinas_ioc",
    "iniciativas_ioc": "iniciativas_ioc",
    "eventos_iah": "eventos_iah",
    "acolhimento_iah": "acolhimento_iah",
    "presencas_internacionais": "presencas_estrangeiros",
    "bolsas": "bolsas_mobilidade",
    "missoes": "missoes_trabalho",
    "editais_internos": "editais_internos",
    "producao_cientifica": "producoes_intelectuais",
    "propriedade_intelectual": "propriedade_intelectual",
    "setor_nao_academico": "parceiros_nao_academicos",
}

DIMENSOES_ANEXO3 = [
    {
        "num": 1,
        "slug": "governanca",
        "nome": "Governança e compromisso institucional",
        "blocos": ["governanca_ies", "governanca", "plano_acao_pei", "riscos"],
    },
    {
        "num": 2,
        "slug": "cooperacao",
        "nome": "Cooperação e visibilidade internacional",
        "blocos": ["convenios", "cotutelas", "projetos_cooperacao"],
    },
    {
        "num": 3,
        "slug": "curriculo",
        "nome": "Internacionalização do currículo (IoC)",
        "blocos": ["comunicacao_ppgs", "disciplinas_ioc", "iniciativas_ioc"],
    },
    {
        "num": 4,
        "slug": "casa",
        "nome": "Internacionalização em casa",
        "blocos": ["eventos_iah", "acolhimento_iah", "presencas_internacionais"],
    },
    {
        "num": 5,
        "slug": "mobilidade",
        "nome": "Mobilidade acadêmica internacional",
        "blocos": ["bolsas", "missoes", "editais_internos"],
    },
    {
        "num": 6,
        "slug": "producao",
        "nome": "Produção intelectual internacionalizada",
        "blocos": ["producao_cientifica", "propriedade_intelectual"],
    },
    {
        "num": 7,
        "slug": "setor-nao-academico",
        "nome": "Ações com setor não acadêmico",
        "blocos": ["setor_nao_academico"],
    },
]


def _colecao_tem_registro(db, rede: str, colecao: str) -> bool:
    tabela = TABELA_DA_COLECAO.get(colecao)
    if not tabela:
        return True
    try:
        row = db.execute(
            text(f"SELECT 1 FROM {tabela} WHERE rede_id = :r LIMIT 1"),  # noqa: S608 (nome vem do mapa fixo)
            {"r": rede},
        ).fetchone()
        return row is not None
    except Exception:
        db.rollback()
        return True


def _dimensoes_vazias(db, rede: str) -> list[dict]:
    vazias = []
    for d in DIMENSOES_ANEXO3:
        achados = [_colecao_tem_registro(db, rede, b) for b in d["blocos"]]
        if not any(achados):
            vazias.append(d)
    return vazias


def _reunioes_sem_comprovantes(db, rede: str, hoje=None) -> list[dict]:
    """Lista reuniões/checkpoints já realizados sem ata ou anexos comprobatórios."""
    from datetime import date

    data_ref = hoje or date.today()
    try:
        rows = db.execute(
            text(
                """
                SELECT r.id, r.data, r.tipo_reuniao, r.periodo_referencia, r.tema_id, t.nome
                FROM reunioes r
                LEFT JOIN tema t ON t.id = r.tema_id
                WHERE r.rede_id = :r
                  AND r.data IS NOT NULL
                  AND r.data < :hoje
                  AND r.arquivo_id IS NULL
                  AND NOT EXISTS (
                      SELECT 1 FROM reuniao_anexos ra WHERE ra.reuniao_id = r.id
                  )
                ORDER BY r.data ASC
                """
            ),
            {"r": rede, "hoje": data_ref},
        ).fetchall()
    except Exception:
        db.rollback()
        return []

    return [
        {
            "id": str(row[0]),
            "data": row[1].strftime("%d/%m/%Y") if hasattr(row[1], "strftime") else str(row[1]),
            "tipo_reuniao": row[2] or "ordinaria",
            "periodo_referencia": row[3] or "",
            "tema_id": str(row[4]) if row[4] else None,
            "tema_nome": row[5] or "",
        }
        for row in rows
    ]


def _notificar_comprovantes_reunioes(db, rede: str, sigla: str, hoje=None) -> None:
    pendentes = _reunioes_sem_comprovantes(db, rede, hoje=hoje)
    if not pendentes:
        return

    from app.services.hooks.reuniao_hooks import (
        montar_alvo_reuniao,
        rotulo_reuniao,
        url_reuniao,
    )

    por_tema: dict[str | None, list[dict]] = {}
    for p in pendentes:
        por_tema.setdefault(p["tema_id"], []).append(p)

    for tema_id, lista_p in por_tema.items():
        n = len(lista_p)
        corpo = paragrafo(
            "As reuniões/checkpoints abaixo já ocorreram, mas ainda não possuem ata ou "
            "comprovantes anexados no sistema:"
        ) + lista(
            [
                {
                    "rotulo": f"{rotulo_reuniao(item)} ({item['data']})",
                    "detalhe": url_reuniao(rede, item["id"]),
                }
                for item in lista_p
            ]
        )
        notificar(
            db,
            montar_alvo_reuniao(db, rede, tema_id=tema_id),
            Mensagem(
                tipo="reuniao_sem_comprovantes",
                titulo=f"{n} reunião(ões) aguardando comprovantes",
                assunto=f"Falta enviar comprovantes de {n} reunião(ões) — Rede {sigla}",
                resumo=f"{n} reunião(ões)/checkpoint(s) já realizados estão sem comprovantes anexados.",
                corpo_html=corpo,
                link=url_reuniao(rede, lista_p[0]["id"] if n == 1 else None),
                meta={"rede": rede, "tema_id": tema_id, "total": n},
            ),
        )


def executar():
    """Entry point chamado pelo scheduler."""
    db = SessionLocal()
    try:
        for rede in redes_ativas():
            try:
                info = get_rede_info(db, rede)
                sigla = info.get("sigla", rede.upper())

                _notificar_comprovantes_reunioes(db, rede, sigla)

                tem: dict[str, bool] = {}
                for e in ETAPAS:
                    tem[e["colecao"]] = _colecao_tem_registro(db, rede, e["colecao"])

                faltando = [
                    e
                    for e in ETAPAS
                    if not tem[e["colecao"]]
                    and (not e.get("depende") or tem.get(e["depende"], False))
                ]
                bloqueadas = [
                    e
                    for e in ETAPAS
                    if not tem[e["colecao"]]
                    and e.get("depende")
                    and not tem.get(e["depende"], False)
                ]

                implantada = all(tem.get(c, False) for c in FUNDACAO)
                sem_dimensao = _dimensoes_vazias(db, rede) if implantada else []

                if not faltando and not sem_dimensao:
                    continue

                total = len(faltando) + len(sem_dimensao)
                destino = (
                    faltando[0]["onde"] if faltando else f"dimensoes/{sem_dimensao[0]['slug']}"
                )

                corpo = ""
                if faltando:
                    corpo += paragrafo(
                        "Estes itens ainda não têm nenhum registro na Rede. A ordem "
                        "abaixo é a que funciona: cada um depende do anterior."
                    ) + grade(
                        ["O que falta", "Onde", "Por que importa"],
                        [[e["rotulo"], e["onde"], e["porque"]] for e in faltando],
                    )
                if bloqueadas:
                    corpo += destaque(
                        "Depois destes",
                        lista(
                            [
                                {"rotulo": e["rotulo"], "detalhe": f"espera {e['depende']}"}
                                for e in bloqueadas
                            ]
                        ),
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
                        lista(
                            [
                                {
                                    "rotulo": f"Dimensão {d['num']} — {d['nome']}",
                                    "detalhe": url_modulo(rede, f"dimensoes/{d['slug']}"),
                                }
                                for d in sem_dimensao
                            ]
                        ),
                        "aviso",
                    )
                    corpo += paragrafo(
                        "Dimensão sem nenhum registro é uma frente inteira do "
                        "Anexo III sem nada a declarar, e a avaliação da CAPES lê "
                        "dimensão por dimensão — não o total da Rede."
                    )
                corpo += paragrafo(
                    "Este aviso para de chegar sozinho, item a item, conforme a Rede cadastra."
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
                    rede,
                    len(faltando),
                    len(sem_dimensao),
                )
            except Exception:
                logger.error("[dados-rede] falha em %s", rede, exc_info=True)
    finally:
        db.close()
