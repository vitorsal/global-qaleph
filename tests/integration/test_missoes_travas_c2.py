# -*- coding: utf-8 -*-
"""Tarefa 79 (4.1 C.2): travas das missões de trabalho.

(a) missão do Comitê Gestor só para membro ativo do CG ou do CA;
(b) passagem só em classe econômica com tarifa promocional;
(c) missão IN (estrangeiro no Brasil) fixa a diária no Grupo B.
"""

import uuid

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models.governanca import ComiteRede, MembroComite
from app.schemas.mobilidade import MissaoTrabalhoCreate
from app.services.mobilidade_service import _exigir_participante_dos_comites


BASE = {
    "titulo": "Missão de teste",
    "membro_nome": "Profa. Teste",
    "pais_destino": "França",
    "duracao_dias": 10,
    "tema_id": str(uuid.uuid4()),
    "fonte_recurso": "fap",
}


def test_classe_tarifaria_so_economica_promocional():
    ok = MissaoTrabalhoCreate(**BASE, classe_tarifaria="economica_promocional")
    assert ok.classe_tarifaria == "economica_promocional"
    for classe in ("executiva", "economica_cheia", "primeira"):
        with pytest.raises(ValidationError, match="tarifa promocional"):
            MissaoTrabalhoCreate(**BASE, classe_tarifaria=classe)


def test_missao_in_fica_no_grupo_b():
    base_in = {**BASE, "tipo_fluxo": "IN", "pais_origem": "Chile", "pais_destino": "Brasil"}
    assert MissaoTrabalhoCreate(**base_in).grupo_pais_portaria_132 == "B"
    with pytest.raises(ValidationError, match="Grupo B"):
        MissaoTrabalhoCreate(**base_in, grupo_pais_portaria_132="D")


def test_missao_do_comite_gestor_so_para_membro_dos_comites():
    db = SessionLocal()
    rede = "demo"
    comite = ComiteRede(id=uuid.uuid4(), rede_id=rede, tipo_comite="ADMINISTRATIVO")
    db.add(comite)
    db.flush()
    nome = f"Membro Ativo {uuid.uuid4().hex[:6]}"
    membro = MembroComite(
        id=uuid.uuid4(),
        comite_id=comite.id,
        rede_id=rede,
        instituicao_id="UFG",
        nome_representante=nome,
        papel_comite="MEMBRO_RI",
        status="ativo",
    )
    db.add(membro)
    db.flush()
    try:
        cg = MissaoTrabalhoCreate(**{**BASE, "tema_id": None, "instituicao_id": "UFG"})

        # Participante que não é membro: recusado.
        with pytest.raises(HTTPException) as exc:
            _exigir_participante_dos_comites(db, rede, cg)
        assert exc.value.status_code == 422

        # Pelo id do membro ativo: aceito.
        cg.membro_comite_id = membro.id
        _exigir_participante_dos_comites(db, rede, cg)

        # Pelo nome do membro ativo: aceito e o id é preenchido.
        pelo_nome = MissaoTrabalhoCreate(
            **{**BASE, "tema_id": None, "instituicao_id": "UFG", "membro_nome": nome.upper()}
        )
        _exigir_participante_dos_comites(db, rede, pelo_nome)
        assert pelo_nome.membro_comite_id == membro.id

        # Membro inativo não serve.
        membro.status = "inativo"
        db.flush()
        with pytest.raises(HTTPException):
            _exigir_participante_dos_comites(db, rede, cg)

        # Missão de Tema/Projeto não passa por essa trava.
        _exigir_participante_dos_comites(db, rede, MissaoTrabalhoCreate(**BASE))
    finally:
        db.rollback()
        db.execute(text("DELETE FROM membros_comite WHERE id = :i"), {"i": membro.id})
        db.execute(text("DELETE FROM comites WHERE id = :i"), {"i": comite.id})
        db.commit()
        db.close()
