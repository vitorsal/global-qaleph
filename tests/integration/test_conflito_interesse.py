# -*- coding: utf-8 -*-
"""Tarefas 78, 86 e 87 — conflito de interesses e declarações na seleção/concessão de bolsas.

- 78 (Edital 17.6): Pró-Reitor ativo que coordena projeto concorrente não avalia a chamada;
- 87 (4.1 A.1): parentesco até o 3º grau com coordenador, comissão ou Pró-Reitor (portador
  do AUXPE) e autoindicação de quem coordena ou já coordenou o projeto;
- 86 (4.1 A.4): concessão exige declaração de não acumulação (Form. 9.9) e de parentesco.
"""

import uuid
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.core.database import SessionLocal
from app.models import DiagnosticoIes, Projeto, Rede, Tema
from app.models.acesso import VinculoParentesco
from app.models.governanca import ComiteRede, MembroComite
from app.models.onda0_entidades import BeneficiarioRede, EditalInterno
from app.services import conflito_interesse_service as cis


@pytest.fixture
def cenario():
    db = SessionLocal()
    rede = f"ci_{uuid.uuid4().hex[:6]}"
    db.add(
        Rede(id=rede, nome=rede, ativa=True, periodo_inicio="2026-01-01", periodo_fim="2030-12-31")
    )
    db.commit()
    db.add(DiagnosticoIes(rede_id=rede, ies="UFG", papel="coordenadora", is_coordenadora=True))
    db.commit()
    tema = Tema(id=uuid.uuid4(), nome="Tema CI", rede_id=rede, numero=1, ods=[4])
    coord = BeneficiarioRede(id=uuid.uuid4(), rede_id=rede, nome="Coord", email="coord@ufg.br")
    ex_coord = BeneficiarioRede(id=uuid.uuid4(), rede_id=rede, nome="Ex", email="ex@ufg.br")
    bolsista = BeneficiarioRede(id=uuid.uuid4(), rede_id=rede, nome="Bolsista", email="b@ufg.br")
    db.add_all([tema, coord, ex_coord, bolsista])
    db.flush()
    projeto = Projeto(
        id=f"PRJ-{uuid.uuid4().hex[:6]}",
        rede_id=rede,
        tema_id=tema.id,
        titulo="Projeto CI",
        coordenador_beneficiario_id=ex_coord.id,
        status="ativo",
    )
    db.add(projeto)
    db.flush()
    cis.registrar_troca_de_coordenador(projeto, coord.id)
    projeto.coordenador_beneficiario_id = coord.id
    comite = ComiteRede(id=uuid.uuid4(), rede_id=rede, tipo_comite="GESTOR")
    db.add(comite)
    db.flush()
    db.add(
        MembroComite(
            id=uuid.uuid4(),
            comite_id=comite.id,
            rede_id=rede,
            instituicao_id="UFG",
            nome_representante="Pró-Reitor",
            papel_comite="MEMBRO_PRO_REITORIA",
            email="coord@ufg.br",
            status="ativo",
        )
    )
    edital = EditalInterno(rede_id=rede, titulo="Chamada CI", tema_id=tema.id)
    db.add(edital)
    db.commit()
    try:
        yield SimpleNamespace(
            db=db,
            rede=rede,
            projeto=projeto,
            coord=coord,
            ex=ex_coord,
            bolsista=bolsista,
            edital=edital,
            tema=tema,
        )
    finally:
        db.rollback()
        for sql in (
            "DELETE FROM vinculos_parentesco WHERE rede_id = :r",
            "DELETE FROM membros_comite WHERE rede_id = :r",
            "DELETE FROM comites WHERE rede_id = :r",
            "DELETE FROM editais_internos WHERE rede_id = :r",
            "DELETE FROM projeto WHERE rede_id = :r",
            "DELETE FROM beneficiarios WHERE rede_id = :r",
            "DELETE FROM tema WHERE rede_id = :r",
            "DELETE FROM diagnostico_ies WHERE rede_id = :r",
            # Rede sintética do teste (mesma limpeza do `_limpar_rede` dos testes da Onda 3).
            "DELETE FROM auditoria_mutacao WHERE rede_id = :r",
            "DELETE FROM redes WHERE id = :r",
        ):
            db.execute(text(sql), {"r": rede})
        db.commit()
        db.close()


def test_pro_reitor_coordenador_nao_avalia_a_chamada(cenario):
    db, rede = cenario.db, cenario.rede
    with pytest.raises(HTTPException) as exc:
        cis.validar_comissao_avaliacao(
            db, rede, [{"nome": "PR", "email": "COORD@ufg.br"}], tema_id=cenario.tema.id
        )
    assert "17.6" in exc.value.detail
    # Chamada de outro Tema: o projeto dele não concorre.
    assert cis.validar_comissao_avaliacao(db, rede, ["coord@ufg.br"], tema_id=uuid.uuid4()) == [
        {"nome": "coord@ufg.br", "email": "coord@ufg.br"}
    ]
    # Avaliador comum passa e é normalizado.
    assert cis.validar_comissao_avaliacao(db, rede, [{"email": " Outro@UFG.br "}]) == [
        {"nome": "outro@ufg.br", "email": "outro@ufg.br"}
    ]


def test_autoindicacao_mesmo_apos_deixar_a_coordenacao(cenario):
    db, rede = cenario.db, cenario.rede
    bolsa = SimpleNamespace(
        projeto_id=cenario.projeto.id, edital_interno_id=None, instituicao_id="UFG"
    )
    for quem in (cenario.coord, cenario.ex):
        with pytest.raises(HTTPException, match="autoindicação"):
            cis.validar_conflitos_indicacao_bolsa(db, rede, bolsa, quem)
    cis.validar_conflitos_indicacao_bolsa(db, rede, bolsa, cenario.bolsista)


def test_parentesco_com_coordenador_comissao_ou_pro_reitor(cenario):
    db, rede = cenario.db, cenario.rede
    bolsa = SimpleNamespace(
        projeto_id=cenario.projeto.id, edital_interno_id=cenario.edital.id, instituicao_id="UFG"
    )
    db.add(VinculoParentesco(rede_id=rede, email_a="b@ufg.br", email_b="ex@ufg.br", grau=2))
    db.commit()
    with pytest.raises(HTTPException, match="coordenador do projeto"):
        cis.validar_conflitos_indicacao_bolsa(db, rede, bolsa, cenario.bolsista)

    db.execute(text("DELETE FROM vinculos_parentesco WHERE rede_id = :r"), {"r": rede})
    cenario.edital.comissao_avaliacao = [{"nome": "Av", "email": "avaliador@ufg.br"}]
    db.add(VinculoParentesco(rede_id=rede, email_a="avaliador@ufg.br", email_b="b@ufg.br", grau=3))
    db.commit()
    with pytest.raises(HTTPException, match="comissão de avaliação"):
        cis.validar_conflitos_indicacao_bolsa(db, rede, bolsa, cenario.bolsista)


def test_concessao_exige_declaracoes():
    ben = SimpleNamespace(declaracao_nao_acumulacao=False)
    with pytest.raises(HTTPException) as exc:
        cis.exigir_declaracoes_concessao(SimpleNamespace(declaracao_ausencia_parentesco=False), ben)
    assert "parentesco" in exc.value.detail and "não acumulação" in exc.value.detail
    ben.declaracao_nao_acumulacao = True
    cis.exigir_declaracoes_concessao(
        SimpleNamespace(declaracao_ausencia_parentesco=True, declaracao_nao_acumulacao=False), ben
    )
