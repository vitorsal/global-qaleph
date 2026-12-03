# -*- coding: utf-8 -*-
"""
planejamento_service.py — Regras de negócio e persistência de Temas, Planos de Ação e PEI.
"""

import json
import uuid
from datetime import date
from typing import Any
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, text as sa_text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.events import dispatch
from app.core.security import gerar_hash_cpf
from app.models import (
    DiagnosticoIes,
    DimensaoIndicador,
    Orcamento,
    PlanoAcao,
    PlanoAcaoPei,
    Projeto,
    Tema,
    TemaPpg,
)
from app.schemas.planejamento import (
    PlanoAcaoCreate,
    PlanoAcaoPeiCreate,
    PlanoAcaoUpdate,
    PorteAgregadoResponse,
    ProjetoCreate,
    ProjetoUpdate,
    TemaCreate,
    TemaPpgCreate,
    TemaUpdate,
    validar_justificativa_nao_execucao,
)
from app.services.filtros_service import (
    aplicar_filtros_cruzados,
    buscar_tema_por_ref,
    mapa_temas_rede,
    resolver_tema_id,
)
from app.tasks.lib.ingestao import reclassificar_ppg_ingestao


def deserializar_campo(valor: Any, padrao: Any = None) -> Any:
    """Garante a desserialização de listas/dicionários que possam vir como JSON string ou array de caracteres."""
    if valor is None:
        return padrao
    if isinstance(valor, list) and valor and valor[0] == "[" and valor[-1] == "]":
        try:
            return json.loads("".join(valor))
        except Exception:
            pass
    if isinstance(valor, str):
        try:
            return json.loads(valor)
        except Exception:
            return padrao if padrao is not None else valor
    return valor


def serializar_tema(t: Tema, progresso_medio: float = 0.0, total_acoes: int = 0) -> dict[str, Any]:
    """Serializa a entidade Tema para formato compatível com TemaResponse."""
    return {
        "id": getattr(t, "id", None),
        "nome": t.nome,
        "rede_id": t.rede_id,
        "numero": t.numero,
        "coordenador": t.coordenador,
        "coordenador_id": getattr(t, "coordenador_id", None),
        "user_id": getattr(t, "coordenador_id", None),
        "ods": deserializar_campo(t.ods, []),
        "politicas": deserializar_campo(t.politicas, []),
        "coordenadores": deserializar_campo(t.coordenadores, None),
        "grandes_areas": deserializar_campo(t.grandes_areas, []),
        "ies_participantes": deserializar_campo(t.ies_participantes, []),
        "justificativa": t.justificativa,
        "objetivos": t.objetivos,
        "coordenador_cpf": getattr(t, "coordenador_cpf", None),
        "coordenador_regime_vinculo": getattr(t, "coordenador_regime_vinculo", None),
        "coordenador_ppg": getattr(t, "coordenador_ppg", None),
        "coordenador_aposentado": getattr(t, "coordenador_aposentado", False),
        "ano_referencia": getattr(t, "ano_referencia", None),
        "arquivo_id": getattr(t, "arquivo_id", None),
        "indicado_por_reuniao_id": getattr(t, "indicado_por_reuniao_id", None),
        "coordenador_data_titulacao": getattr(t, "coordenador_data_titulacao", None),
        "coordenador_declaracao_cadin": getattr(t, "coordenador_declaracao_cadin", None),
        "coordenador_adimplente_capes": getattr(t, "coordenador_adimplente_capes", None),
        "numero_auxpe": getattr(t, "numero_auxpe", None),
        "progresso_medio": round(progresso_medio, 1),
        "total_acoes": total_acoes,
    }


def serializar_plano(p: PlanoAcao, tema_nome: str | None = None) -> dict[str, Any]:
    """Serializa a entidade PlanoAcao para formato compatível com PlanoAcaoResponse."""
    return {
        "id": p.id,
        "rede_id": p.rede_id,
        "tema_id": getattr(p, "tema_id", None),
        "tema_nome": tema_nome or getattr(p, "tema_nome", None) or "",
        "ies": p.ies,
        "numero": p.numero,
        "titulo": p.titulo,
        "descricao": p.descricao,
        "tipo": p.tipo,
        "responsavel": p.responsavel,
        "responsavel_email": getattr(p, "responsavel_email", None),
        "parceiro": p.parceiro,
        "status": p.status,
        "progresso": p.progresso or 0,
        "data_inicio": p.data_inicio,
        "data_fim": p.data_fim,
        "prazo": p.prazo,
        "orcamento": float(p.orcamento) if p.orcamento is not None else None,
        "ods": deserializar_campo(p.ods, []),
        "politicas": deserializar_campo(p.politicas, []),
        "reduz_assimetrias": bool(p.reduz_assimetrias),
        "justificativa_nao_execucao": p.justificativa_nao_execucao,
        "indicadores": deserializar_campo(p.indicadores, None),
        "justificativa": getattr(p, "justificativa", None),
        "objetivos": getattr(p, "objetivos", None),
        "alinhamento_ods": deserializar_campo(getattr(p, "alinhamento_ods", None), None),
        "acoes_inclusao": getattr(p, "acoes_inclusao", None),
        "indicadores_metas": deserializar_campo(getattr(p, "indicadores_metas", None), None),
        "ies_participantes": deserializar_campo(getattr(p, "ies_participantes", None), None),
        "marco_ano_avaliacao": getattr(p, "marco_ano_avaliacao", None),
        "meta_1_ano": float(p.meta_1_ano) if getattr(p, "meta_1_ano", None) is not None else None,
        "meta_2_ano": float(p.meta_2_ano) if getattr(p, "meta_2_ano", None) is not None else None,
        "meta_3_ano": float(p.meta_3_ano) if getattr(p, "meta_3_ano", None) is not None else None,
        "meta_5_ano": float(p.meta_5_ano) if getattr(p, "meta_5_ano", None) is not None else None,
        "valor_atingido_1_ano": (
            float(p.valor_atingido_1_ano)
            if getattr(p, "valor_atingido_1_ano", None) is not None
            else None
        ),
        "valor_atingido_2_ano": (
            float(p.valor_atingido_2_ano)
            if getattr(p, "valor_atingido_2_ano", None) is not None
            else None
        ),
        "valor_atingido_3_ano": (
            float(p.valor_atingido_3_ano)
            if getattr(p, "valor_atingido_3_ano", None) is not None
            else None
        ),
        "valor_atingido_5_ano": (
            float(p.valor_atingido_5_ano)
            if getattr(p, "valor_atingido_5_ano", None) is not None
            else None
        ),
        "arquivo_id": getattr(p, "arquivo_id", None),
        "estrategias_comunicacao_externa": getattr(p, "estrategias_comunicacao_externa", None),
        "mecanismos_transferencia_conhecimento": getattr(
            p, "mecanismos_transferencia_conhecimento", None
        ),
    }


def serializar_pei(pei: PlanoAcaoPei) -> dict[str, Any]:
    """Serializa a entidade PlanoAcaoPei para formato compatível com PlanoAcaoPeiResponse."""
    return {
        "id": pei.id,
        "rede_id": pei.rede_id,
        "ies": pei.ies,
        "papel": pei.papel,
        "status": pei.status,
        "data_envio": pei.data_envio,
        "ano_inicio": getattr(pei, "ano_inicio", None),
        "ano_fim": getattr(pei, "ano_fim", None),
        "ato_normativo": getattr(pei, "ato_normativo", None),
        "link_publico": getattr(pei, "link_publico", None),
        "eixos": deserializar_campo(getattr(pei, "eixos", None), None),
        "metas_resumo": getattr(pei, "metas_resumo", None),
        "arquivo_id": pei.arquivo_id,
        "alinhamento_pdi": deserializar_campo(pei.alinhamento_pdi, None),
        "anuencia": deserializar_campo(pei.anuencia, None),
        "pdi_referencia": deserializar_campo(pei.pdi_referencia, None),
        "ano_referencia": getattr(pei, "ano_referencia", None),
        "pdi_inicio": getattr(pei, "pdi_inicio", None),
        "pdi_fim": getattr(pei, "pdi_fim", None),
        "pdi_link": getattr(pei, "pdi_link", None),
        "anuencia_responsavel_nome": getattr(pei, "anuencia_responsavel_nome", None),
        "anuencia_cargo": getattr(pei, "anuencia_cargo", None),
        "anuencia_data": getattr(pei, "anuencia_data", None),
        "anuencia_arquivo_id": getattr(pei, "anuencia_arquivo_id", None),
    }


# ── 1. Temas Estratégicos ───────────────────────────────────────────────────
def obter_ies_do_tema(db: Session, rede_id: str, tema_id: UUID | str) -> set[str]:
    """Retorna siglas em minúsculas das IES vinculadas a um tema via Tema ou TemaPpg."""
    tema = buscar_tema_por_ref(db, rede_id, tema_id)
    siglas: set[str] = set()
    if tema:
        for ies_val in deserializar_campo(tema.ies_participantes, []) or []:
            if isinstance(ies_val, str) and ies_val.strip():
                siglas.add(ies_val.strip().lower())
        ppgs_tema = (
            db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id, TemaPpg.tema_id == tema.id).all()
        )
    else:
        ppgs_tema = []
    for tp in ppgs_tema:
        if tp.ies and tp.ies.strip():
            siglas.add(tp.ies.strip().lower())
    return siglas


def listar_temas(db: Session, rede_id: str) -> list[dict[str, Any]]:
    """Lista todos os temas estratégicos da rede calculando o progresso percentual agregado."""
    temas = db.query(Tema).filter(Tema.rede_id == rede_id).order_by(Tema.numero.asc()).all()
    resultado = []

    for t in temas:
        acoes = (
            db.query(PlanoAcao)
            .filter(
                PlanoAcao.rede_id == rede_id,
                PlanoAcao.tema_id == t.id,
            )
            .all()
        )

        total = len(acoes)
        progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0
        resultado.append(serializar_tema(t, progresso_medio=progresso, total_acoes=total))

    return resultado


def _buscar_tema_por_nome(db: Session, rede_id: str, tema_ref: UUID | str) -> Tema | None:
    """Busca um Tema na rede por UUID (`tema.id`) ou nome case-insensitive."""
    return buscar_tema_por_ref(db, rede_id, tema_ref)


def obter_tema(db: Session, rede_id: str, tema_nome: UUID | str) -> dict[str, Any]:
    """Recupera um tema estratégico (por ID ou nome) com todas as suas ações vinculadas."""
    t = buscar_tema_por_ref(db, rede_id, tema_nome)

    if not t:
        raise HTTPException(
            status_code=404, detail=f"Tema '{tema_nome}' não encontrado na rede '{rede_id}'."
        )

    acoes = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_id == t.id,
        )
        .order_by(PlanoAcao.numero.asc())
        .all()
    )

    total = len(acoes)
    progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0

    tema_dict = serializar_tema(t, progresso_medio=progresso, total_acoes=total)
    tema_dict["acoes"] = [serializar_plano(a, tema_nome=t.nome) for a in acoes]
    return tema_dict


def criar_tema(db: Session, rede_id: str, dados: TemaCreate) -> dict[str, Any]:
    """
    Cadastra um novo tema estratégico na rede com UUID técnico (`id`) e gera
    automaticamente um plano de ação rascunho associado.
    """
    nome_limpo = (dados.nome or "").strip()
    existente = (
        db.query(Tema)
        .filter(
            Tema.rede_id == rede_id,
            func.lower(func.trim(Tema.nome)) == nome_limpo.lower(),
        )
        .first()
    )

    if existente:
        raise HTTPException(
            status_code=409, detail=f"Tema com o nome '{nome_limpo}' já existe nesta rede."
        )

    coordenador_id = dados.coordenador_id or dados.user_id
    coordenador_nome = dados.coordenador

    # Se coordenador_id foi informado mas coordenador_nome não, busca nome do usuário ou membro
    if coordenador_id and not coordenador_nome:
        try:
            from app.models import Usuario

            user_obj = None
            if "-" in str(coordenador_id):
                user_obj = db.query(Usuario).filter(Usuario.id == uuid.UUID(coordenador_id)).first()
            if not user_obj:
                user_obj = db.query(Usuario).filter(Usuario.email == str(coordenador_id)).first()
            coordenador_nome = user_obj.nome or user_obj.email if user_obj else str(coordenador_id)
        except Exception:
            coordenador_nome = str(coordenador_id)

    novo_tema = Tema(
        id=uuid.uuid4(),
        nome=nome_limpo,
        rede_id=rede_id,
        numero=dados.numero,
        coordenador=coordenador_nome,
        coordenador_id=coordenador_id,
        ods=dados.ods,
        politicas=dados.politicas,
        coordenadores=dados.coordenadores,
        grandes_areas=dados.grandes_areas,
        ies_participantes=dados.ies_participantes,
        justificativa=dados.justificativa,
        objetivos=dados.objetivos,
        coordenador_cpf=dados.coordenador_cpf,
        coordenador_regime_vinculo=dados.coordenador_regime_vinculo,
        coordenador_ppg=dados.coordenador_ppg,
        coordenador_aposentado=bool(dados.coordenador_aposentado)
        if dados.coordenador_aposentado is not None
        else False,
        ano_referencia=dados.ano_referencia,
        arquivo_id=dados.arquivo_id,
        indicado_por_reuniao_id=dados.indicado_por_reuniao_id,
        coordenador_data_titulacao=dados.coordenador_data_titulacao,
        coordenador_declaracao_cadin=dados.coordenador_declaracao_cadin,
        coordenador_adimplente_capes=dados.coordenador_adimplente_capes,
        numero_auxpe=dados.numero_auxpe,
    )
    db.add(novo_tema)
    db.flush()

    # Criação automática do Plano de Ação rascunho associado ao Tema
    plano_rascunho = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_id == novo_tema.id,
        )
        .first()
    )

    if not plano_rascunho:
        plano_rascunho = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede_id,
            tema_id=novo_tema.id,
            tema_nome=novo_tema.nome,
            titulo=f"Plano de Ação - {novo_tema.nome}",
            descricao=f"Plano de Ação estratégico para o tema {novo_tema.nome}",
            tipo="plano_estrategico",
            status="rascunho",
            progresso=0,
            responsavel=coordenador_nome,
            justificativa=novo_tema.justificativa or None,
            objetivos=novo_tema.objetivos or None,
            alinhamento_ods=novo_tema.ods or None,
            acoes_inclusao=None,
            indicadores_metas=None,
        )
        db.add(plano_rascunho)

    db.commit()
    db.refresh(novo_tema)
    return serializar_tema(novo_tema)


def atualizar_tema(
    db: Session, rede_id: str, tema_nome: UUID | str, dados: TemaUpdate
) -> dict[str, Any]:
    """Atualiza atributos do tema estratégico (localizado por ID ou nome), incluindo renomeação segura de `nome`."""
    tema = buscar_tema_por_ref(db, rede_id, tema_nome)

    if not tema:
        raise HTTPException(status_code=404, detail=f"Tema '{tema_nome}' não encontrado.")

    update_dict = dados.model_dump(exclude_unset=True)
    if "user_id" in update_dict and "coordenador_id" not in update_dict:
        update_dict["coordenador_id"] = update_dict["user_id"]

    nome_alterado = False
    if "nome" in update_dict:
        novo_nome = (update_dict["nome"] or "").strip()
        if not novo_nome:
            raise HTTPException(status_code=422, detail="O nome do tema não pode ser vazio.")
        update_dict["nome"] = novo_nome
        if novo_nome.lower() != (tema.nome or "").strip().lower():
            conflito = (
                db.query(Tema)
                .filter(
                    Tema.rede_id == rede_id,
                    Tema.id != tema.id,
                    func.lower(func.trim(Tema.nome)) == novo_nome.lower(),
                )
                .first()
            )
            if conflito:
                raise HTTPException(
                    status_code=409,
                    detail=f"Tema com o nome '{novo_nome}' já existe nesta rede.",
                )
        nome_alterado = novo_nome != tema.nome

    for campo, valor in update_dict.items():
        if hasattr(tema, campo):
            setattr(tema, campo, valor)

    if nome_alterado:
        db.query(PlanoAcao).filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_id == tema.id,
        ).update({"tema_nome": tema.nome}, synchronize_session=False)
        db.query(TemaPpg).filter(
            TemaPpg.rede_id == rede_id,
            TemaPpg.tema_id == tema.id,
        ).update({"tema_nome": tema.nome}, synchronize_session=False)
        db.query(Orcamento).filter(
            Orcamento.rede_id == rede_id,
            Orcamento.tema_id == tema.id,
        ).update({"tema": tema.nome}, synchronize_session=False)

    db.commit()
    db.refresh(tema)

    acoes = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_id == tema.id,
        )
        .all()
    )
    total = len(acoes)
    progresso = sum(a.progresso or 0 for a in acoes) / total if total > 0 else 0.0

    return serializar_tema(tema, progresso_medio=progresso, total_acoes=total)


def deletar_tema(db: Session, rede_id: str, tema_nome: UUID | str) -> bool:
    """Exclui o tema e suas ações em cascata, bloqueando se houver vínculos restritivos."""
    tema = buscar_tema_por_ref(db, rede_id, tema_nome)

    if not tema:
        raise HTTPException(status_code=404, detail=f"Tema '{tema_nome}' não encontrado.")

    try:
        db.query(PlanoAcao).filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.tema_id == tema.id,
        ).delete(synchronize_session=False)
        db.query(TemaPpg).filter(
            TemaPpg.rede_id == rede_id,
            TemaPpg.tema_id == tema.id,
        ).delete(synchronize_session=False)
        db.delete(tema)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Não é possível excluir o tema pois existem projetos, produções ou parceiros vinculados a ele.",
        ) from exc
    return True


# ── 2. Planos de Ação ───────────────────────────────────────────────────────
def _agregar_orcamentos_por_tema(db: Session, rede_id: str) -> dict[UUID, float]:
    """Agrega os valores aprovados na tabela orcamento por tema_id (UUID)."""
    linhas = (
        db.query(
            Orcamento.tema_id,
            func.coalesce(func.sum(Orcamento.aprovado), 0),
        )
        .filter(Orcamento.rede_id == rede_id, Orcamento.tema_id.isnot(None))
        .group_by(Orcamento.tema_id)
        .all()
    )
    return {tid: float(total or 0) for tid, total in linhas if tid}


def listar_planos_acao(
    db: Session,
    rede_id: str,
    tema_nome: str | None = None,
    ies: str | None = None,
    status: str | None = None,
    tema_id: str | None = None,
    ano: int | None = None,
) -> list[dict[str, Any]]:
    """Lista ações dos planos aplicando filtros opcionais."""
    query = db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede_id)

    if status:
        query = query.filter(PlanoAcao.status == status)
    query = aplicar_filtros_cruzados(
        query,
        db,
        rede_id,
        PlanoAcao,
        ies=ies,
        tema_id=tema_id or tema_nome,
        ano=ano,
    )

    planos = query.order_by(PlanoAcao.numero.asc(), PlanoAcao.data_inicio.asc()).all()
    orc_por_tema = _agregar_orcamentos_por_tema(db, rede_id)
    mapa_temas = mapa_temas_rede(db, rede_id)
    resultado = []
    for p in planos:
        item = serializar_plano(p, tema_nome=mapa_temas.get(p.tema_id))
        if p.tema_id and p.tema_id in orc_por_tema and orc_por_tema[p.tema_id] > 0:
            item["orcamento"] = orc_por_tema[p.tema_id]
        resultado.append(item)
    return resultado


def obter_plano_acao(db: Session, rede_id: str, plano_id: UUID) -> dict[str, Any]:
    """Recupera uma ação específica por UUID."""
    plano = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.id == plano_id,
        )
        .first()
    )

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")
    mapa_temas = mapa_temas_rede(db, rede_id)
    item = serializar_plano(plano, tema_nome=mapa_temas.get(plano.tema_id))
    orc_por_tema = _agregar_orcamentos_por_tema(db, rede_id)
    if plano.tema_id and plano.tema_id in orc_por_tema and orc_por_tema[plano.tema_id] > 0:
        item["orcamento"] = orc_por_tema[plano.tema_id]
    return item


def _sincronizar_indicadores_plano_acao(db: Session, plano: PlanoAcao) -> int:
    """Sincroniza metas de 2º e 5º ano (e indicadores estruturados) de PlanoAcao com DimensaoIndicador."""
    db.query(DimensaoIndicador).filter(DimensaoIndicador.plano_acao_id == plano.id).delete()
    criados = 0
    hoje = date.today()

    def _adicionar(nome: str, valor: Any, meta: Any, marco: str | None) -> None:
        nonlocal criados
        if meta is None:
            return
        try:
            meta_f = float(meta)
        except (TypeError, ValueError):
            return
        if meta_f <= 0:
            return
        try:
            val_f = float(valor) if valor is not None else 0.0
        except (TypeError, ValueError):
            val_f = 0.0
        db.add(
            DimensaoIndicador(
                id=uuid.uuid4(),
                rede_id=plano.rede_id,
                dim=1,
                nome=nome,
                label=f"{plano.tema_nome} — {nome}"[:120],
                valor=val_f,
                meta=meta_f,
                ies=plano.ies,
                atualizado_em=hoje,
                fonte_auto="plano_acao",
                tipo="quantitativo",
                plano_acao_id=plano.id,
                tema_id=getattr(plano, "tema_id", None),
                marco_ano_avaliacao=marco,
            )
        )
        criados += 1

    titulo_base = plano.titulo or f"Ação {plano.numero or ''}".strip()
    _adicionar(
        f"{titulo_base} (Meta 2º Ano)",
        getattr(plano, "valor_atingido_2_ano", None),
        getattr(plano, "meta_2_ano", None),
        "ano_2_intermediario",
    )
    _adicionar(
        f"{titulo_base} (Meta 5º Ano)",
        getattr(plano, "valor_atingido_5_ano", None),
        getattr(plano, "meta_5_ano", None),
        "ano_5_final",
    )

    for item in (deserializar_campo(plano.indicadores_metas, []) or []) + (
        deserializar_campo(plano.indicadores, []) or []
    ):
        if not isinstance(item, dict):
            continue
        nome_ind = item.get("nome") or item.get("titulo")
        if not nome_ind:
            continue
        val_atual = item.get("valor") or item.get("atingido") or item.get("situacao_atual") or 0
        if item.get("meta") is not None:
            _adicionar(
                str(nome_ind),
                val_atual,
                item.get("meta"),
                item.get("marco_ano_avaliacao") or getattr(plano, "marco_ano_avaliacao", None),
            )
            continue
        if item.get("meta_2_ano") is not None:
            _adicionar(
                f"{nome_ind} (Meta 2º Ano)",
                val_atual,
                item.get("meta_2_ano"),
                "ano_2_intermediario",
            )
        meta_final_val = (
            item.get("meta_final") if item.get("meta_final") is not None else item.get("meta_5_ano")
        )
        if meta_final_val is not None:
            _adicionar(
                f"{nome_ind} (Meta 5º Ano)",
                val_atual,
                meta_final_val,
                "ano_5_final",
            )

    return criados


def sincronizar_todos_planos_para_indicadores(db: Session, rede_id: str) -> dict[str, Any]:
    """Reconcilia todos os planos de ação da rede com a tabela dimensao_indicador."""
    planos = db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede_id).all()
    total_indicadores = 0
    for plano in planos:
        total_indicadores += _sincronizar_indicadores_plano_acao(db, plano)
    db.commit()
    return {
        "ok": True,
        "rede_id": rede_id,
        "planos_processados": len(planos),
        "indicadores_sincronizados": total_indicadores,
    }


def _resolver_dados_responsavel(
    db: Session,
    rede_id: str,
    responsavel: str | None,
    responsavel_email: str | None,
) -> tuple[str | None, str | None]:
    """Normaliza nome e e-mail do responsável e preenche o nome via membro/usuário se ausente."""
    nome_limpo = str(responsavel).strip() or None if responsavel is not None else None
    email_limpo = (
        str(responsavel_email).strip().lower() or None if responsavel_email is not None else None
    )
    if email_limpo and not nome_limpo:
        try:
            from app.models import Usuario
            from app.services import membros_repo

            membro = membros_repo.obter_dict(db, rede_id, email_limpo)
            if membro and membro.get("nome"):
                nome_limpo = str(membro["nome"]).strip() or None
            else:
                usr = db.query(Usuario).filter(func.lower(Usuario.email) == email_limpo).first()
                if usr and usr.nome:
                    nome_limpo = str(usr.nome).strip() or None
        except Exception:
            pass
    return nome_limpo, email_limpo


def criar_plano_acao(db: Session, rede_id: str, dados: PlanoAcaoCreate) -> dict[str, Any]:
    """Cria uma nova ação associada a um tema estratégico válido."""
    ref_tema = dados.tema_id if dados.tema_id is not None else dados.tema_nome
    tema = buscar_tema_por_ref(db, rede_id, ref_tema)

    if not tema:
        raise HTTPException(
            status_code=400,
            detail=f"Não é possível criar ação: tema '{ref_tema}' não existe na rede '{rede_id}'.",
        )

    resp_nome, resp_email = _resolver_dados_responsavel(
        db, rede_id, dados.responsavel, dados.responsavel_email
    )

    novo_plano = PlanoAcao(
        id=uuid.uuid4(),
        rede_id=rede_id,
        tema_id=tema.id,
        tema_nome=tema.nome,
        ies=dados.ies,
        numero=dados.numero,
        titulo=dados.titulo,
        descricao=dados.descricao,
        tipo=dados.tipo,
        responsavel=resp_nome,
        responsavel_email=resp_email,
        parceiro=dados.parceiro,
        status=dados.status,
        progresso=dados.progresso,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        prazo=dados.prazo,
        orcamento=dados.orcamento,
        ods=dados.ods,
        politicas=dados.politicas,
        reduz_assimetrias=dados.reduz_assimetrias,
        justificativa_nao_execucao=dados.justificativa_nao_execucao,
        indicadores=dados.indicadores,
        justificativa=dados.justificativa,
        objetivos=dados.objetivos,
        alinhamento_ods=dados.alinhamento_ods,
        acoes_inclusao=dados.acoes_inclusao,
        indicadores_metas=dados.indicadores_metas,
        ies_participantes=dados.ies_participantes,
        marco_ano_avaliacao=dados.marco_ano_avaliacao,
        meta_1_ano=dados.meta_1_ano,
        meta_2_ano=dados.meta_2_ano,
        meta_3_ano=dados.meta_3_ano,
        meta_5_ano=dados.meta_5_ano,
        valor_atingido_1_ano=dados.valor_atingido_1_ano,
        valor_atingido_2_ano=dados.valor_atingido_2_ano,
        valor_atingido_3_ano=dados.valor_atingido_3_ano,
        valor_atingido_5_ano=dados.valor_atingido_5_ano,
        arquivo_id=dados.arquivo_id,
        estrategias_comunicacao_externa=dados.estrategias_comunicacao_externa,
        mecanismos_transferencia_conhecimento=dados.mecanismos_transferencia_conhecimento,
    )
    db.add(novo_plano)
    db.flush()
    _sincronizar_indicadores_plano_acao(db, novo_plano)
    db.commit()
    db.refresh(novo_plano)
    depois = serializar_plano(novo_plano)
    dispatch(db, rede_id, "planos", str(novo_plano.id), None, depois)
    return depois


def atualizar_plano_acao(
    db: Session,
    rede_id: str,
    plano_id: UUID,
    dados: PlanoAcaoUpdate,
) -> dict[str, Any]:
    """Atualiza atributos da ação do plano."""
    plano = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.id == plano_id,
        )
        .first()
    )

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")

    antes = serializar_plano(plano)
    update_dict = dados.model_dump(exclude_unset=True)
    if "tema_id" in update_dict or "tema_nome" in update_dict:
        ref_tema = update_dict.pop("tema_id", None)
        if ref_tema is None:
            ref_tema = update_dict.pop("tema_nome", None)
        else:
            update_dict.pop("tema_nome", None)
        if ref_tema is not None:
            tema = buscar_tema_por_ref(db, rede_id, ref_tema)
            if not tema:
                raise HTTPException(
                    status_code=400,
                    detail=f"Tema '{ref_tema}' não encontrado na rede '{rede_id}'.",
                )
            plano.tema_id = tema.id
            plano.tema_nome = tema.nome

    if "responsavel" in update_dict or "responsavel_email" in update_dict:
        resp_nome_arg = update_dict.get("responsavel", plano.responsavel)
        resp_email_arg = update_dict.get(
            "responsavel_email", getattr(plano, "responsavel_email", None)
        )
        resp_nome, resp_email = _resolver_dados_responsavel(
            db, rede_id, resp_nome_arg, resp_email_arg
        )
        update_dict["responsavel"] = resp_nome
        update_dict["responsavel_email"] = resp_email

    for campo, valor in update_dict.items():
        if hasattr(plano, campo):
            setattr(plano, campo, valor)

    try:
        validar_justificativa_nao_execucao(plano)
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    _sincronizar_indicadores_plano_acao(db, plano)
    db.commit()
    db.refresh(plano)
    depois = serializar_plano(plano)
    dispatch(db, rede_id, "planos", str(plano.id), antes, depois)
    return depois


def enviar_aviso_responsavel_plano(
    db: Session,
    rede_id: str,
    plano_id: UUID,
    mensagem_extra: str | None = None,
) -> dict[str, Any]:
    """Envia aviso manual por e-mail e in-app para o responsável cadastrado na ação."""
    from app.services.hooks.plano_acao_hooks import notificar_responsavel_acao

    plano = obter_plano_acao(db=db, rede_id=rede_id, plano_id=plano_id)
    email = str(plano.get("responsavel_email") or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=422,
            detail="Esta ação não possui e-mail de responsável cadastrado para envio de avisos.",
        )

    enviados = notificar_responsavel_acao(
        db,
        rede_id,
        plano,
        motivo="lembrete",
        mensagem_extra=mensagem_extra,
    )
    return {
        "ok": enviados > 0,
        "plano_id": str(plano_id),
        "responsavel_email": email,
        "notificados": enviados,
    }


def deletar_plano_acao(db: Session, rede_id: str, plano_id: UUID) -> bool:
    """Exclui uma ação do plano."""
    plano = (
        db.query(PlanoAcao)
        .filter(
            PlanoAcao.rede_id == rede_id,
            PlanoAcao.id == plano_id,
        )
        .first()
    )

    if not plano:
        raise HTTPException(status_code=404, detail=f"Ação do plano '{plano_id}' não encontrada.")

    db.delete(plano)
    db.commit()
    return True


# ── 3. Plano de Ação PEI (Plano Estratégico de Internacionalização) ─────────
def listar_peis(db: Session, rede_id: str) -> list[dict[str, Any]]:
    """Lista todos os registros de PEI por IES na rede."""
    peis = (
        db.query(PlanoAcaoPei)
        .filter(PlanoAcaoPei.rede_id == rede_id)
        .order_by(PlanoAcaoPei.ies.asc())
        .all()
    )
    return [serializar_pei(p) for p in peis]


def obter_pei(db: Session, rede_id: str, ies: str) -> dict[str, Any]:
    """Recupera o PEI da IES solicitada."""
    pei = (
        db.query(PlanoAcaoPei)
        .filter(
            PlanoAcaoPei.rede_id == rede_id,
            PlanoAcaoPei.ies == ies,
        )
        .first()
    )

    if not pei:
        raise HTTPException(status_code=404, detail=f"PEI da IES '{ies}' não encontrado.")
    return serializar_pei(pei)


def salvar_pei(db: Session, rede_id: str, dados: PlanoAcaoPeiCreate) -> dict[str, Any]:
    """Cadastra ou atualiza o status e arquivos do PEI da IES."""
    pei = (
        db.query(PlanoAcaoPei)
        .filter(
            PlanoAcaoPei.rede_id == rede_id,
            PlanoAcaoPei.ies == dados.ies,
        )
        .first()
    )

    if not pei:
        json_opcionais = {
            k: v
            for k, v in (
                ("eixos", dados.eixos),
                ("alinhamento_pdi", dados.alinhamento_pdi),
                ("anuencia", dados.anuencia),
                ("pdi_referencia", dados.pdi_referencia),
            )
            if v is not None
        }
        pei = PlanoAcaoPei(
            id=uuid.uuid4(),
            rede_id=rede_id,
            ies=dados.ies,
            papel=dados.papel,
            status=dados.status,
            data_envio=dados.data_envio,
            ato_normativo=dados.ato_normativo,
            ano_inicio=int(dados.ano_inicio) if dados.ano_inicio not in (None, "") else None,
            ano_fim=int(dados.ano_fim) if dados.ano_fim not in (None, "") else None,
            link_publico=dados.link_publico,
            metas_resumo=dados.metas_resumo,
            arquivo_id=dados.arquivo_id,
            ano_referencia=dados.ano_referencia,
            pdi_inicio=dados.pdi_inicio,
            pdi_fim=dados.pdi_fim,
            pdi_link=dados.pdi_link,
            anuencia_responsavel_nome=dados.anuencia_responsavel_nome,
            anuencia_cargo=dados.anuencia_cargo,
            anuencia_data=dados.anuencia_data,
            anuencia_arquivo_id=dados.anuencia_arquivo_id,
            **json_opcionais,
        )
        db.add(pei)
    else:
        pei.papel = dados.papel
        pei.status = dados.status
        pei.data_envio = dados.data_envio
        for attr in (
            "ato_normativo",
            "link_publico",
            "eixos",
            "metas_resumo",
            "ano_referencia",
            "pdi_inicio",
            "pdi_fim",
            "pdi_link",
            "anuencia_responsavel_nome",
            "anuencia_cargo",
            "anuencia_data",
            "anuencia_arquivo_id",
        ):
            val = getattr(dados, attr, None)
            if val is not None:
                setattr(pei, attr, val)
        if dados.ano_inicio not in (None, ""):
            pei.ano_inicio = int(dados.ano_inicio)
        if dados.ano_fim not in (None, ""):
            pei.ano_fim = int(dados.ano_fim)
        if dados.arquivo_id is not None:
            pei.arquivo_id = dados.arquivo_id
        if dados.alinhamento_pdi:
            pei.alinhamento_pdi = dados.alinhamento_pdi
        if dados.anuencia:
            pei.anuencia = dados.anuencia
        if dados.pdi_referencia:
            pei.pdi_referencia = dados.pdi_referencia

    db.commit()
    db.refresh(pei)
    return serializar_pei(pei)


# ── 4. Vínculo de PPGs aos Temas (tema_ppg) e Regras CAPES ──────────────────
def serializar_tema_ppg(v: TemaPpg, tema_nome: str | None = None) -> dict[str, Any]:
    nota_val = str(v.nota).strip().upper() if v.nota is not None else v.nota
    idhm_val = getattr(v, "idhm_municipio", None)
    return {
        "id": v.id,
        "rede_id": v.rede_id,
        "tema_id": getattr(v, "tema_id", None),
        "tema_nome": tema_nome or getattr(v, "tema_nome", None) or "",
        "ies": v.ies,
        "codigo_ppg": v.codigo_ppg,
        "nome_ppg": v.nome_ppg,
        "nota": nota_val,
        "is_ies_coordenadora": bool(v.is_ies_coordenadora),
        "area_avaliacao": v.area_avaliacao,
        "modalidade": v.modalidade,
        "situacao_ppg": getattr(v, "situacao_ppg", None),
        "natureza_ppg": getattr(v, "natureza_ppg", None),
        "is_ppg_em_rede": getattr(v, "is_ppg_em_rede", None),
        "ies_representante_sucupira": getattr(v, "ies_representante_sucupira", None),
        "quadrienio_referencia": getattr(v, "quadrienio_referencia", None),
        "elegivel_fomento": getattr(v, "elegivel_fomento", None),
        "status_validacao_quadrienal": getattr(v, "status_validacao_quadrienal", None),
        "comprovante_quadrienal_id": getattr(v, "comprovante_quadrienal_id", None),
        "arquivo_id": getattr(v, "arquivo_id", None),
        "declaracao_sem_sombreamento": getattr(v, "declaracao_sem_sombreamento", None),
        "municipio_ppg": getattr(v, "municipio_ppg", None),
        "uf_ppg": getattr(v, "uf_ppg", None),
        "idhm_municipio": float(idhm_val) if idhm_val is not None else None,
        "idhm_ate_0699": getattr(v, "idhm_ate_0699", None),
    }


def vincular_ppg_tema(db: Session, rede_id: str, dados: TemaPpgCreate) -> dict[str, Any]:
    """Vincula um PPG a um Tema Estratégico registrando nota e IES para validações CAPES."""
    ref_tema = dados.tema_id if dados.tema_id is not None else dados.tema_nome
    tema = buscar_tema_por_ref(db, rede_id, ref_tema)
    if not tema:
        raise HTTPException(
            status_code=404, detail=f"Tema '{ref_tema}' não encontrado na rede '{rede_id}'."
        )

    # Identifica se a IES do PPG é a Coordenadora da rede
    row_coord = db.execute(
        sa_text("SELECT ies_coordenadora FROM redes WHERE id = :r"),
        {"r": rede_id},
    ).fetchone()
    ies_coord = (row_coord[0] or "").strip().upper() if row_coord and row_coord[0] else ""

    if not ies_coord:
        row_diag = db.execute(
            sa_text(
                "SELECT ies FROM diagnostico_ies WHERE rede_id = :r AND (is_coordenadora = TRUE OR LOWER(papel) = 'coordenadora') LIMIT 1"
            ),
            {"r": rede_id},
        ).fetchone()
        ies_coord = (row_diag[0] or "").strip().upper() if row_diag and row_diag[0] else ""

    is_coord = dados.is_ies_coordenadora or (dados.ies.strip().upper() == ies_coord)

    existente = (
        db.query(TemaPpg)
        .filter(
            TemaPpg.rede_id == rede_id,
            TemaPpg.tema_id == tema.id,
            TemaPpg.codigo_ppg == dados.codigo_ppg,
        )
        .first()
    )

    nota_str = str(dados.nota).strip().upper()
    elegivel_fomento = (
        dados.elegivel_fomento if dados.elegivel_fomento is not None else (nota_str != "A")
    )
    if nota_str == "A":
        # Nota "A" só libera fomento com Quadrienal validada + comprovante PDF (Form 10.4)
        status_q = dados.status_validacao_quadrienal or (
            existente.status_validacao_quadrienal if existente else "pendente"
        )
        comprovante_q = dados.comprovante_quadrienal_id or (
            existente.comprovante_quadrienal_id if existente else None
        )
        elegivel_fomento = status_q == "validado" and comprovante_q is not None

    idhm_resolvido = dados.idhm_municipio
    if idhm_resolvido is None and getattr(dados, "municipio_ppg", None):
        mun_norm = dados.municipio_ppg.strip().lower()
        uf_norm = (dados.uf_ppg or "").strip().upper() or None
        row_idhm = db.execute(
            sa_text(
                "SELECT idhm FROM catalogo_idhm_municipio "
                "WHERE LOWER(TRIM(municipio)) = :mun "
                + ("AND UPPER(TRIM(uf)) = :uf " if uf_norm else "")
                + "LIMIT 1"
            ),
            {"mun": mun_norm, **({"uf": uf_norm} if uf_norm else {})},
        ).fetchone()
        if row_idhm and row_idhm[0] is not None:
            idhm_resolvido = float(row_idhm[0])

    if existente:
        existente.tema_id = tema.id
        existente.tema_nome = tema.nome
        existente.ies = dados.ies
        existente.nome_ppg = dados.nome_ppg or existente.nome_ppg
        existente.nota = nota_str
        existente.is_ies_coordenadora = is_coord
        existente.elegivel_fomento = elegivel_fomento
        if dados.area_avaliacao:
            existente.area_avaliacao = dados.area_avaliacao
        if dados.modalidade:
            existente.modalidade = dados.modalidade
        for campo in (
            "situacao_ppg",
            "natureza_ppg",
            "is_ppg_em_rede",
            "ies_representante_sucupira",
            "quadrienio_referencia",
            "status_validacao_quadrienal",
            "comprovante_quadrienal_id",
            "arquivo_id",
            "declaracao_sem_sombreamento",
            "municipio_ppg",
            "uf_ppg",
            "idhm_municipio",
        ):
            val = idhm_resolvido if campo == "idhm_municipio" else getattr(dados, campo, None)
            if val is not None:
                setattr(existente, campo, val)
        db.commit()
        reclassificar_ppg_ingestao(db, rede_id=rede_id, codigo_ppg=existente.codigo_ppg)
        from app.tasks.lib.ingestao import disparar_coleta_reativa

        disparar_coleta_reativa(
            db,
            rede_id=rede_id,
            modulos=("ppgs_urls", "dimensoes_calcular"),
            ies=existente.ies,
            motivo="vincular_ppg_tema",
        )
        db.commit()
        db.refresh(existente)
        return serializar_tema_ppg(existente, tema_nome=tema.nome)

    campos_novos: dict[str, Any] = {
        "id": uuid.uuid4(),
        "rede_id": rede_id,
        "tema_id": tema.id,
        "tema_nome": tema.nome,
        "ies": dados.ies,
        "codigo_ppg": dados.codigo_ppg,
        "nome_ppg": dados.nome_ppg,
        "nota": nota_str,
        "is_ies_coordenadora": is_coord,
        "area_avaliacao": dados.area_avaliacao,
        "modalidade": dados.modalidade,
        "elegivel_fomento": elegivel_fomento,
    }
    for campo in (
        "situacao_ppg",
        "natureza_ppg",
        "is_ppg_em_rede",
        "ies_representante_sucupira",
        "quadrienio_referencia",
        "status_validacao_quadrienal",
        "comprovante_quadrienal_id",
        "arquivo_id",
        "declaracao_sem_sombreamento",
        "municipio_ppg",
        "uf_ppg",
        "idhm_municipio",
    ):
        val = idhm_resolvido if campo == "idhm_municipio" else getattr(dados, campo, None)
        if val is not None:
            campos_novos[campo] = val

    novo_vinculo = TemaPpg(**campos_novos)
    db.add(novo_vinculo)
    db.commit()
    reclassificar_ppg_ingestao(db, rede_id=rede_id, codigo_ppg=novo_vinculo.codigo_ppg)
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    disparar_coleta_reativa(
        db,
        rede_id=rede_id,
        modulos=("ppgs_urls", "dimensoes_calcular"),
        ies=novo_vinculo.ies,
        motivo="vincular_ppg_tema",
    )
    db.commit()
    db.refresh(novo_vinculo)
    return serializar_tema_ppg(novo_vinculo)


def listar_ppgs_tema(
    db: Session, rede_id: str, tema_nome: UUID | str | None = None
) -> list[dict[str, Any]]:
    """Lista todos os PPGs vinculados a temas da rede."""
    query = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id)
    if tema_nome and str(tema_nome).strip().lower() not in ("todos", "todas"):
        tema = buscar_tema_por_ref(db, rede_id, tema_nome)
        if not tema:
            return []
        query = query.filter(TemaPpg.tema_id == tema.id)
    vinculos = query.order_by(TemaPpg.ies.asc(), TemaPpg.nota.desc()).all()
    mapa_temas = mapa_temas_rede(db, rede_id)
    return [serializar_tema_ppg(v, tema_nome=mapa_temas.get(v.tema_id)) for v in vinculos]


def listar_ppgs_tema_filtrados(
    db: Session,
    rede_id: str,
    tema_nome: UUID | str | None = None,
    ies: str | None = None,
    ano: int | None = None,
) -> list[dict[str, Any]]:
    """Lista PPGs de temas aplicando os filtros opcionais de IES e ano."""
    ppgs = listar_ppgs_tema(db=db, rede_id=rede_id, tema_nome=tema_nome)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        ies_low = ies.strip().lower()
        ppgs = [p for p in ppgs if str(p.get("ies") or "").strip().lower() == ies_low]
    if ano is not None:
        ppgs = [
            p
            for p in ppgs
            if str(ano) in str(p.get("quadrienio_referencia") or "")
            or getattr(p.get("criado_em"), "year", None) == ano
        ]
    return ppgs


def desvincular_ppg_tema(db: Session, rede_id: str, vinculo_id: UUID) -> bool:
    """Remove o vínculo de um PPG a um tema."""
    vinculo = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id, TemaPpg.id == vinculo_id).first()
    if not vinculo:
        raise HTTPException(status_code=404, detail="Vínculo de PPG não encontrado.")
    cod_ppg = vinculo.codigo_ppg
    db.delete(vinculo)
    db.commit()
    if cod_ppg:
        reclassificar_ppg_ingestao(db, rede_id=rede_id, codigo_ppg=cod_ppg)
        db.commit()
    return True


def validar_regra_ppg_coordenadora(
    db: Session, rede_id: str, tema_nome: UUID | str
) -> dict[str, Any]:
    """
    Valida a regra definitiva do Edital CAPES:
    O tema deve possuir pelo menos um PPG com nota 5, 6 ou 7 da Instituição Coordenadora.
    """
    row_coord = db.execute(
        sa_text("SELECT ies_coordenadora FROM redes WHERE id = :r"),
        {"r": rede_id},
    ).fetchone()
    ies_coord = (row_coord[0] or "").strip().upper() if row_coord and row_coord[0] else None

    if not ies_coord:
        row_diag = db.execute(
            sa_text(
                "SELECT ies FROM diagnostico_ies WHERE rede_id = :r AND (is_coordenadora = TRUE OR LOWER(papel) = 'coordenadora') LIMIT 1"
            ),
            {"r": rede_id},
        ).fetchone()
        ies_coord = (row_diag[0] or "").strip().upper() if row_diag and row_diag[0] else None

    tema = buscar_tema_por_ref(db, rede_id, tema_nome)
    nome_exibicao = tema.nome if tema else str(tema_nome)
    if tema:
        ppgs_tema = (
            db.query(TemaPpg)
            .filter(
                TemaPpg.rede_id == rede_id,
                TemaPpg.tema_id == tema.id,
            )
            .all()
        )
    else:
        ppgs_tema = []

    ppgs_validos = [
        serializar_tema_ppg(p, tema_nome=nome_exibicao)
        for p in ppgs_tema
        if (p.is_ies_coordenadora or (ies_coord and p.ies.strip().upper() == ies_coord))
        and str(p.nota).strip() in ("5", "6", "7")
    ]

    atende = len(ppgs_validos) > 0
    mensagem = (
        f"Tema '{nome_exibicao}' atende à exigência do Edital CAPES: possui {len(ppgs_validos)} PPG(s) nota >= 5 da IES Coordenadora ({ies_coord})."
        if atende
        else f"Tema '{nome_exibicao}' NÃO atende à exigência do Edital CAPES: deve possuir pelo menos um PPG nota 5, 6 ou 7 da Instituição Coordenadora ({ies_coord or 'não definida'})."
    )

    return {
        "tema_id": tema.id if tema else None,
        "tema_nome": nome_exibicao,
        "ies_coordenadora": ies_coord,
        "atende_regra": atende,
        "total_ppgs_tema": len(ppgs_tema),
        "ppgs_validos": ppgs_validos,
        "mensagem": mensagem,
    }


# ── 6. CRUD Relacional de Projetos da Rede ──────────────────────────────────
def listar_projetos(
    db: Session,
    rede_id: str,
    ies: str | None = None,
    tema_id: str | None = None,
    status: str | None = None,
) -> list[Projeto]:
    q = db.query(Projeto).filter(Projeto.rede_id == rede_id)
    if ies and ies.strip() and ies.strip().lower() not in ("todos", "todas"):
        q = q.filter(func.lower(Projeto.ies_executora) == ies.strip().lower())
    if tema_id and str(tema_id).strip() and str(tema_id).strip().lower() not in ("todos", "todas"):
        tema_obj = buscar_tema_por_ref(db, rede_id, tema_id)
        if not tema_obj:
            return []
        q = q.filter(Projeto.tema_id == tema_obj.id)
    if status and status.strip():
        q = q.filter(func.lower(Projeto.status) == status.strip().lower())
    return q.order_by(Projeto.criado_em.desc()).all()


def obter_projeto(db: Session, rede_id: str, projeto_id: str) -> Projeto:
    proj = db.query(Projeto).filter(Projeto.rede_id == rede_id, Projeto.id == projeto_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail=f"Projeto '{projeto_id}' não encontrado.")
    return proj


def _hash_do_cpf_coordenador(valor: str | None) -> str | None:
    """Hash do CPF a partir do token `<hash>|<NN>` dos schemas (ou de um CPF em claro)."""
    texto = str(valor or "").strip()
    if not texto or "*" in texto:
        return None
    if "|" in texto:
        return texto.split("|", 1)[0]
    digitos = "".join(c for c in texto if c.isdigit())
    return gerar_hash_cpf(digitos) if len(digitos) == 11 else None


def _validar_elegibilidade_coordenador_projeto(
    db: Session,
    rede_id: str,
    coordenador_beneficiario_id: UUID | None,
    coordenador_cpf_hash: str | None,
    status_proj: str | None,
    exclude_projeto_id: str | None = None,
) -> None:
    """Valida D-12 (aposentado não coordena) e D-05 (1 projeto ativo por coordenador).

    A busca é pelo hash do CPF (5.5): beneficiários e projetos não guardam CPF em claro.
    """
    from app.models.onda0_entidades import BeneficiarioRede

    ben = None
    if coordenador_beneficiario_id is not None:
        ben = (
            db.query(BeneficiarioRede)
            .filter(BeneficiarioRede.id == coordenador_beneficiario_id)
            .first()
        )
    elif coordenador_cpf_hash:
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.rede_id == rede_id,
                BeneficiarioRede.cpf_hash == coordenador_cpf_hash,
            )
            .first()
        )

    if ben and getattr(ben, "aposentado", False):
        raise HTTPException(
            status_code=422,
            detail="Pesquisador aposentado não pode coordenar projeto (Edital CAPES Global / D-12).",
        )

    status_norm = (status_proj or "ativo").strip().lower()
    if status_norm in ("concluido", "cancelado"):
        return

    filtros_coord = []
    if coordenador_beneficiario_id is not None:
        filtros_coord.append(Projeto.coordenador_beneficiario_id == coordenador_beneficiario_id)
    if coordenador_cpf_hash:
        filtros_coord.append(Projeto.coordenador_cpf_hash == coordenador_cpf_hash)
    if not filtros_coord:
        return

    from sqlalchemy import or_

    q = db.query(Projeto).filter(
        Projeto.rede_id == rede_id,
        or_(*filtros_coord),
        or_(Projeto.status.is_(None), ~func.lower(Projeto.status).in_(("concluido", "cancelado"))),
    )
    if exclude_projeto_id:
        q = q.filter(Projeto.id != exclude_projeto_id)
    if q.first():
        raise HTTPException(
            status_code=422,
            detail="Coordenador já possui projeto ativo na rede (limite de 1 projeto por coordenador — D-05).",
        )


def criar_projeto(db: Session, rede_id: str, dados: ProjetoCreate) -> Projeto:
    proj_id = (dados.id or "").strip() or str(uuid.uuid4())
    existente = db.query(Projeto).filter(Projeto.rede_id == rede_id, Projeto.id == proj_id).first()
    if existente:
        raise HTTPException(status_code=409, detail=f"Projeto '{proj_id}' já existe nesta rede.")

    _validar_elegibilidade_coordenador_projeto(
        db,
        rede_id=rede_id,
        coordenador_beneficiario_id=dados.coordenador_beneficiario_id,
        coordenador_cpf_hash=_hash_do_cpf_coordenador(dados.coordenador_cpf),
        status_proj=dados.status,
    )

    tema_uuid = resolver_tema_id(db, rede_id, dados.tema_id, obrigatorio=True)

    proj = Projeto(
        id=proj_id,
        rede_id=rede_id,
        tema_id=tema_uuid,
        titulo=dados.titulo,
        descricao=dados.descricao,
        coordenador=dados.coordenador,
        ies_executora=dados.ies_executora,
        status=dados.status,
        coordenador_cpf=dados.coordenador_cpf,
        coordenador_beneficiario_id=dados.coordenador_beneficiario_id,
        data_titulacao_doutorado=dados.data_titulacao_doutorado,
        regime_vinculo=dados.regime_vinculo,
        ppg_vinculado=dados.ppg_vinculado,
        declaracao_nacionalidade=bool(dados.declaracao_nacionalidade)
        if dados.declaracao_nacionalidade is not None
        else False,
        declaracao_militar=bool(dados.declaracao_militar)
        if dados.declaracao_militar is not None
        else False,
        declaracao_eleitoral=bool(dados.declaracao_eleitoral)
        if dados.declaracao_eleitoral is not None
        else False,
        declaracao_sem_impedimento_saida=bool(dados.declaracao_sem_impedimento_saida)
        if dados.declaracao_sem_impedimento_saida is not None
        else False,
        declaracao_sem_restricao_cadin=bool(dados.declaracao_sem_restricao_cadin)
        if dados.declaracao_sem_restricao_cadin is not None
        else False,
        declaracao_adimplente_capes=bool(dados.declaracao_adimplente_capes)
        if dados.declaracao_adimplente_capes is not None
        else False,
        declaracao_saude=bool(dados.declaracao_saude)
        if dados.declaracao_saude is not None
        else False,
        vigencia_inicio=dados.vigencia_inicio,
        vigencia_fim=dados.vigencia_fim,
        numero_auxpe=dados.numero_auxpe,
        arquivo_id=dados.arquivo_id,
        evento_impeditivo_data=dados.evento_impeditivo_data,
        evento_impeditivo_tipo=dados.evento_impeditivo_tipo,
        data_comunicacao_capes=dados.data_comunicacao_capes,
    )
    db.add(proj)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=422, detail=f"Violação de integridade/elegibilidade do projeto: {exc.orig}"
        ) from exc
    db.refresh(proj)
    return proj


def atualizar_projeto(db: Session, rede_id: str, projeto_id: str, dados: ProjetoUpdate) -> Projeto:
    proj = obter_projeto(db, rede_id, projeto_id)
    upd = dados.model_dump(exclude_unset=True)
    if "tema_id" in upd and upd["tema_id"] is not None:
        upd["tema_id"] = resolver_tema_id(db, rede_id, upd["tema_id"], obrigatorio=True)
    _validar_elegibilidade_coordenador_projeto(
        db,
        rede_id=rede_id,
        coordenador_beneficiario_id=upd.get(
            "coordenador_beneficiario_id", proj.coordenador_beneficiario_id
        ),
        coordenador_cpf_hash=(
            _hash_do_cpf_coordenador(upd["coordenador_cpf"])
            if upd.get("coordenador_cpf")
            else proj.coordenador_cpf_hash
        ),
        status_proj=upd.get("status", proj.status),
        exclude_projeto_id=proj.id,
    )
    if "coordenador_beneficiario_id" in upd:
        from app.services.conflito_interesse_service import registrar_troca_de_coordenador

        registrar_troca_de_coordenador(proj, upd["coordenador_beneficiario_id"])
    for campo, valor in upd.items():
        setattr(proj, campo, valor)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=422, detail=f"Violação de integridade/elegibilidade do projeto: {exc.orig}"
        ) from exc
    db.refresh(proj)
    return proj


def excluir_projeto(db: Session, rede_id: str, projeto_id: str) -> None:
    proj = obter_projeto(db, rede_id, projeto_id)
    db.delete(proj)
    db.commit()


def obter_porte_agregado(db: Session, rede_id: str) -> PorteAgregadoResponse:
    """Computa porte agregado da rede (PPGs nota >= 3 em funcionamento, limitado a 200, GC-012)."""
    ies_count = db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_id).count()
    ppgs = db.query(TemaPpg).filter(TemaPpg.rede_id == rede_id).all()

    elegiveis_vistos: set[tuple[str, str]] = set()
    por_ies: dict[str, int] = {}
    desconsiderados = 0

    for p in ppgs:
        sit = (
            str(getattr(p, "situacao_ppg", "em_funcionamento") or "em_funcionamento")
            .strip()
            .lower()
        )
        nota = str(p.nota or "").strip().upper()
        if sit in ("em_desativacao", "desativado") or nota not in ("3", "4", "5", "6", "7"):
            desconsiderados += 1
            continue
        chave = (str(p.ies), str(p.codigo_ppg))
        if chave in elegiveis_vistos:
            continue
        elegiveis_vistos.add(chave)
        por_ies[str(p.ies)] = por_ies.get(str(p.ies), 0) + 1

    total = len(elegiveis_vistos)
    return PorteAgregadoResponse(
        rede_id=rede_id,
        qtd_ies=ies_count,
        total_ppgs_elegiveis=total,
        porte_agregado_limitado=min(total, 200),
        por_ies=por_ies,
        ppgs_desconsiderados=desconsiderados,
    )
