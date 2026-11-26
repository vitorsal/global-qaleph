# -*- coding: utf-8 -*-
"""
test_ingestao_triagem.py — Testes dos endpoints de triagem, aprovação/promoção
e descarte de registros coletados em `ingestao_institucional`.
"""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    DiagnosticoIes,
    DiagnosticoMobilidade,
    IngestaoInstitucional,
    PainelConfig,
    ParceiroNaoAcademico,
    ProducaoImpactoSociedade,
    ProducaoIntelectual,
    ProjetoCooperacaoAcademica,
    Rede,
    Tema,
)


def _setup_rede_teste():
    rede_id = f"tst_ing_{uuid.uuid4().hex[:8]}"
    with SessionLocal() as db:
        db.add(Rede(id=rede_id, nome="Rede Teste Ingestão", ativa=True, config={"sigla": "TST"}))
        db.flush()
        db.add(PainelConfig(rede_id=rede_id, rede_nome="Rede Teste Ingestão"))
        db.flush()
        db.add(
            DiagnosticoIes(
                rede_id=rede_id,
                ies="UFG",
                nome_completo="Universidade Federal de Goiás",
                is_coordenadora=True,
                papel="coordenadora",
            )
        )
        tema = Tema(rede_id=rede_id, nome="Biodiversidade Teste")
        db.add(tema)
        db.flush()
        db.execute(
            text(
                "INSERT INTO ppg_rede (rede_id, codigo_ppg, nome_ppg, ies) VALUES (:r, :c, :n, :i)"
            ),
            {"r": rede_id, "c": "52001016001P1", "n": "Ecologia Teste", "i": "UFG"},
        )
        itens = [
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="openalex",
                categoria="producao",
                chave_externa="W1",
                ano_referencia=2024,
                pertence_rede=False,
                status_triagem="geral_ies",
                titulo="Artigo OpenAlex Teste",
                dados={
                    "doi": "10.1000/test-oa-1",
                    "tipo": "article",
                    "veiculo": "Nature Ecology",
                    "paises_coautores": ["BR", "US"],
                    "coautoria_internacional": True,
                    "is_veiculo_internacional": True,
                    "pais_veiculo": "GB",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_bibliografica",
                chave_externa="CAPES-B1",
                ano_referencia=2023,
                codigo_ppg="52001016001P1",
                pertence_rede=True,
                tema_id=tema.id,
                status_triagem="auto_rede",
                titulo="Artigo CAPES PPG Rede",
                dados={
                    "NM_PROGRAMA_IES": "ECOLOGIA TESTE",
                    "NM_EDITORA": "Elsevier",
                    "NM_PAIS": "HOLANDA",
                    "DS_NATUREZA": "ARTIGO",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_tecnica",
                chave_externa="CAPES-T1",
                ano_referencia=2022,
                codigo_ppg="52001016001P1",
                pertence_rede=True,
                tema_id=tema.id,
                status_triagem="auto_rede",
                titulo="Software Monitoramento Ambiental",
                dados={
                    "DS_NATUREZA": "SOFTWARE",
                    "NM_FINANCIADOR": "EMBRAPA",
                    "DS_FINALIDADE": "Sistema de acompanhamento ambiental.",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="projetos_scba",
                chave_externa="SCBA-1",
                ano_referencia=2024,
                codigo_ppg="52001016001P1",
                pertence_rede=True,
                tema_id=tema.id,
                status_triagem="auto_rede",
                titulo="Projeto SCBA",
                dados={
                    "SG_PROGRAMA_FOMENTO": "MOVE",
                    "NM_PPG": "ECOLOGIA TESTE",
                    "NM_BENEFICIARIO": "PESQUISADOR TESTE",
                    "VL_CONCEDIDO": "$5,000.00",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="bolsas_dri",
                chave_externa="DRI-1",
                ano_referencia=2022,
                pertence_rede=False,
                status_triagem="geral_ies",
                titulo="Bolsista Exterior",
                dados={
                    "ID_PROCESSO": "88888.0001/2022-00",
                    "NM_NIVEL": "DOUTORADO SANDUÍCHE",
                    "NM_PROGRAMA": "CAPES-PRINT",
                    "NM_PAIS_IES_ESTUDO": "ALEMANHA",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="financiadores",
                chave_externa="FIN-1",
                ano_referencia=2023,
                codigo_ppg="52001016001P1",
                pertence_rede=True,
                tema_id=tema.id,
                status_triagem="auto_rede",
                titulo="Fundação Internacional Teste",
                dados={
                    "NM_FINANCIADOR": "HARVARD SCHOOL OF PUBLIC HEALTH",
                    "NM_PAIS_FINANCIADOR": "ESTADOS UNIDOS",
                    "IN_FINANCIADOR_ESTRANGEIRO": "SIM",
                    "NM_PROGRAMA_FOMENTO": "APOIO À PESQUISA",
                },
            ),
            IngestaoInstitucional(
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="teses",
                chave_externa="TES-DESC",
                ano_referencia=2021,
                pertence_rede=False,
                status_triagem="geral_ies",
                titulo="Tese para descartar",
                dados={"NM_SUBTIPO_PRODUCAO": "TESE"},
            ),
        ]
        db.add_all(itens)
        db.commit()
        ids = {i.chave_externa: str(i.id) for i in itens}
        tema_id = str(tema.id)
    return rede_id, tema_id, ids


def _limpar_rede_teste(rede_id: str) -> None:
    with SessionLocal() as db:
        db.query(ProducaoImpactoSociedade).filter_by(rede_id=rede_id).delete()
        db.query(ParceiroNaoAcademico).filter_by(rede_id=rede_id).delete()
        db.query(DiagnosticoMobilidade).filter_by(rede_id=rede_id).delete()
        db.query(ProjetoCooperacaoAcademica).filter_by(rede_id=rede_id).delete()
        db.query(ProducaoIntelectual).filter_by(rede_id=rede_id).delete()
        db.query(IngestaoInstitucional).filter_by(rede_id=rede_id).delete()
        db.execute(text("DELETE FROM ppg_rede WHERE rede_id = :r"), {"r": rede_id})
        db.query(Tema).filter_by(rede_id=rede_id).delete()
        db.query(DiagnosticoIes).filter_by(rede_id=rede_id).delete()
        db.execute(text("DELETE FROM fila_coletores WHERE rede_id = :r"), {"r": rede_id})
        db.execute(text("DELETE FROM auditoria_mutacao WHERE rede_id = :r"), {"r": rede_id})
        db.query(PainelConfig).filter_by(rede_id=rede_id).delete()
        db.query(Rede).filter_by(id=rede_id).delete()
        db.commit()


def test_fluxo_completo_aprovacao_e_descarte_ingestao():
    rede_id, tema_id, ids = _setup_rede_teste()
    tok = criar_jwt(
        {"id": "test-admin", "email": "admin@teste.br", "nome": "Admin", "plataforma": True}
    )
    hdrs = {"Authorization": f"Bearer {tok}"}
    client = TestClient(app)

    try:
        # 1. Resumo
        r_res = client.get(f"/api/ingestao/{rede_id}/resumo", headers=hdrs)
        assert r_res.status_code == 200
        resumo = r_res.json()
        assert resumo["total_pendentes"] >= 6

        # 2. Aprovar lote auto_rede de produção (CAPES-B1 + CAPES-T1)
        r_lote = client.post(
            f"/api/ingestao/{rede_id}/aprovar-lote",
            headers=hdrs,
            json={"dimensao": "producao", "apenas_auto_rede": True},
        )
        assert r_lote.status_code == 200
        assert r_lote.json()["promovidos"] == 2

        # 3. Aprovar OpenAlex informando tema_id explícito
        r_oa = client.post(
            f"/api/ingestao/{rede_id}/aprovar",
            headers=hdrs,
            json={"ids": [ids["W1"]], "dimensao": "producao", "tema_id": tema_id},
        )
        assert r_oa.status_code == 200
        assert r_oa.json()["promovidos"] == 1

        # Reaprovar o mesmo item deve ser idempotente (ja_promovidos)
        r_oa_dup = client.post(
            f"/api/ingestao/{rede_id}/aprovar",
            headers=hdrs,
            json={"ids": [ids["W1"]], "dimensao": "producao", "tema_id": tema_id},
        )
        assert r_oa_dup.status_code == 200
        assert r_oa_dup.json()["ja_promovidos"] == 1

        # 4. Aprovar Cooperação (SCBA)
        r_coop = client.post(
            f"/api/ingestao/{rede_id}/aprovar",
            headers=hdrs,
            json={"ids": [ids["SCBA-1"]], "dimensao": "cooperacao"},
        )
        assert r_coop.status_code == 200
        assert r_coop.json()["promovidos"] == 1

        # 5. Aprovar Mobilidade (DRI)
        r_mob = client.post(
            f"/api/ingestao/{rede_id}/aprovar",
            headers=hdrs,
            json={"ids": [ids["DRI-1"]], "dimensao": "mobilidade"},
        )
        assert r_mob.status_code == 200
        assert r_mob.json()["promovidos"] == 1

        # 6. Aprovar Setor Não Acadêmico (FIN-1 -> ParceiroNaoAcademico)
        r_imp = client.post(
            f"/api/ingestao/{rede_id}/aprovar",
            headers=hdrs,
            json={"ids": [ids["FIN-1"]], "dimensao": "setor-nao-academico"},
        )
        assert r_imp.status_code == 200
        assert r_imp.json()["promovidos"] == 1

        # 7. Descartar tese
        r_desc = client.post(
            f"/api/ingestao/{rede_id}/descartar",
            headers=hdrs,
            json={"ids": [ids["TES-DESC"]]},
        )
        assert r_desc.status_code == 200
        assert r_desc.json()["descartados"] == 1

        # 8. Verificar gravação direta nas tabelas oficiais
        with SessionLocal() as db:
            assert db.query(ProducaoIntelectual).filter_by(rede_id=rede_id).count() == 3
            assert db.query(ProjetoCooperacaoAcademica).filter_by(rede_id=rede_id).count() == 1
            mob = db.query(DiagnosticoMobilidade).filter_by(rede_id=rede_id).one()
            assert mob.continente == "EUROPA" and mob.tipo_fluxo == "OUT"
            parc = db.query(ParceiroNaoAcademico).filter_by(rede_id=rede_id).one()
            assert parc.is_internacional is True
            tes = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="TES-DESC")
                .one()
            )
            assert tes.status_triagem == "descartado"
    finally:
        _limpar_rede_teste(rede_id)
