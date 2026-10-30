# -*- coding: utf-8 -*-
"""
membros_service.py — Regras de negócio para gestão de membros e solicitações ao Comitê Gestor.
"""

import json
import uuid
from datetime import datetime, timezone
from typing import Dict, Any
from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from automacao.schemas.membros import (
    PAPEIS_VALIDOS,
    CadastrarMembroPayload,
    AlterarMembroPayload,
    DesativarMembroPayload,
    SolicitarComiteGestorPayload,
)
from automacao.services.redes_service import exigir_pode_gerir_rede


def cadastrar_membro(db: Session, dados: CadastrarMembroPayload, user: dict) -> Dict[str, Any]:
    """Cadastra ou reativa o vínculo de um membro na rede."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    email = dados.email.strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="E-mail é obrigatório.")
    if dados.papel not in PAPEIS_VALIDOS:
        raise HTTPException(status_code=400, detail=f"Papel '{dados.papel}' inválido.")
    if dados.papel == "coord_tema" and not dados.tema_id:
        raise HTTPException(status_code=400, detail="Coordenação de Tema exige o preenchimento do tema.")
    if dados.papel == "coord_projeto" and not dados.projeto_id:
        raise HTTPException(status_code=400, detail="Coordenação de Projeto exige o preenchimento do projeto.")

    nome = (dados.nome or "").strip() or email
    doc_id = email

    existente = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"),
        {"r": rede, "id": doc_id},
    ).fetchone()

    historico = []
    if existente and isinstance(existente[0], dict):
        dados_atuais = existente[0]
        if dados_atuais.get("ativo") is True:
            raise HTTPException(
                status_code=400,
                detail=f"{nome} já é membro ativo desta rede (papel: {dados_atuais.get('papel')}). Use alterarMembro para trocar o papel.",
            )
        historico = dados_atuais.get("historico", [])

    historico.append({
        "acao": "cadastro",
        "por": user.get("email"),
        "em": datetime.now(timezone.utc).isoformat(),
        "papel": dados.papel,
    })

    membro_dados = {
        "email": email,
        "nome": nome,
        "papel": dados.papel,
        "cpf": dados.cpf,
        "ies_origem": dados.ies_origem,
        "tema_id": dados.tema_id,
        "projeto_id": dados.projeto_id,
        "documento": dados.documento,
        "ativo": True,
        "cadastrado_por": user.get("email"),
        "cadastrado_em": datetime.now(timezone.utc).isoformat(),
        "historico": historico,
    }

    db.execute(
        text("""
            INSERT INTO usuarios (email, nome, criado_em, atualizado_em)
            VALUES (LOWER(:email), :nome, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET nome = COALESCE(usuarios.nome, EXCLUDED.nome);
        """),
        {"email": email, "nome": nome},
    )

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'membros', :doc_id, :dados::jsonb, NOW(), NOW())
            ON CONFLICT (rede_id, colecao, doc_id) DO UPDATE SET dados = :dados::jsonb, atualizado_em = NOW();
        """),
        {"r": rede, "doc_id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

    return {"ok": True, "uid": doc_id, "mensagem": f"Membro {nome} cadastrado com sucesso."}


def alterar_membro(db: Session, dados: AlterarMembroPayload, user: dict) -> Dict[str, Any]:
    """Altera dados, papel ou escopo de um membro existente."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    doc_id = dados.uid or dados.email.strip().lower()

    membro = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"),
        {"r": rede, "id": doc_id},
    ).fetchone()
    if not membro or not isinstance(membro[0], dict):
        raise HTTPException(status_code=404, detail="Membro não encontrado.")

    membro_dados = membro[0]
    historico = membro_dados.get("historico", [])

    mudancas = {}
    campos_alteraveis = ["nome", "papel", "cpf", "ies_origem", "tema_id", "projeto_id", "documento"]
    payload_dict = dados.model_dump(exclude_unset=True)
    for k in campos_alteraveis:
        if k in payload_dict and payload_dict[k] is not None:
            mudancas[k] = payload_dict[k]
            membro_dados[k] = payload_dict[k]

    historico.append({
        "acao": "alteracao",
        "por": user.get("email"),
        "em": datetime.now(timezone.utc).isoformat(),
        "mudancas": {k: v for k, v in mudancas.items() if k in ("papel", "tema_id", "projeto_id", "ies_origem")},
    })
    membro_dados["historico"] = historico
    membro_dados["atualizado_em"] = datetime.now(timezone.utc).isoformat()

    db.execute(
        text("UPDATE colecoes_documentos SET dados = :dados::jsonb, atualizado_em = NOW() WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"),
        {"r": rede, "id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

    return {"ok": True, "mensagem": "Membro alterado com sucesso."}


def desativar_membro(db: Session, dados: DesativarMembroPayload, user: dict) -> Dict[str, Any]:
    """Desativa um membro sem apagar o histórico de auditoria."""
    rede = dados.rede.strip().lower()
    exigir_pode_gerir_rede(db, user, rede)

    doc_id = dados.uid or (dados.email or "").strip().lower()
    motivo = dados.motivo_saida.strip()
    if not motivo:
        raise HTTPException(status_code=400, detail="Motivo da desativação é obrigatório.")

    membro = db.execute(
        text("SELECT dados FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"),
        {"r": rede, "id": doc_id},
    ).fetchone()
    if not membro:
        raise HTTPException(status_code=404, detail="Membro não encontrado.")

    membro_dados = membro[0]
    membro_dados["ativo"] = False
    membro_dados["data_fim"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    membro_dados["motivo_saida"] = motivo
    membro_dados["desativado_por"] = user.get("email")

    historico = membro_dados.get("historico", [])
    historico.append({
        "acao": "desativacao",
        "por": user.get("email"),
        "em": datetime.now(timezone.utc).isoformat(),
        "motivo": motivo,
    })
    membro_dados["historico"] = historico

    db.execute(
        text("UPDATE colecoes_documentos SET dados = :dados::jsonb, atualizado_em = NOW() WHERE rede_id = :r AND colecao = 'membros' AND doc_id = :id"),
        {"r": rede, "id": doc_id, "dados": json.dumps(membro_dados)},
    )
    db.commit()

    return {"ok": True, "mensagem": "Membro desativado com sucesso."}


def reenviar_convite(db: Session, rede: str, email: str, user: dict) -> Dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)
    return {"ok": True, "mensagem": f"Convite reenviado para {email}."}


def solicitar_comite_gestor(db: Session, dados: SolicitarComiteGestorPayload) -> Dict[str, Any]:
    """Formulário público para indicação de membro do Comitê Gestor."""
    rede = dados.rede.strip().lower()
    email = dados.email.strip().lower()
    nome = dados.nome.strip()

    if not rede or not email or not nome:
        raise HTTPException(status_code=400, detail="Rede, nome e e-mail são obrigatórios.")

    doc_id = f"solic_{uuid.uuid4().hex[:12]}"
    solic_dados = {
        "id": doc_id,
        "rede": rede,
        "email": email,
        "nome": nome,
        "ies": dados.ies,
        "cargo": dados.cargo,
        "papel": dados.papel or "comite_gestor",
        "documento": dados.documento,
        "status": "pendente",
        "criado_em": datetime.now(timezone.utc).isoformat(),
    }

    db.execute(
        text("""
            INSERT INTO colecoes_documentos (rede_id, colecao, doc_id, dados, criado_em, atualizado_em)
            VALUES (:r, 'solicitacoes_comite_gestor', :id, :dados::jsonb, NOW(), NOW());
        """),
        {"r": rede, "id": doc_id, "dados": json.dumps(solic_dados)},
    )
    db.commit()

    return {"ok": True, "id": doc_id, "mensagem": "Solicitação registrada com sucesso."}


def descartar_solicitacao_comite_gestor(db: Session, rede: str, solic_id: str, user: dict) -> Dict[str, Any]:
    exigir_pode_gerir_rede(db, user, rede)

    db.execute(
        text("DELETE FROM colecoes_documentos WHERE rede_id = :r AND colecao = 'solicitacoes_comite_gestor' AND doc_id = :id"),
        {"r": rede, "id": solic_id},
    )
    db.commit()

    return {"ok": True, "mensagem": "Solicitação descartada."}
