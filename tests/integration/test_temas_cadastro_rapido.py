"""Teste de criação rápida de Tema Estratégico sem ODS/Políticas obrigatórios no POST."""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import PlanoAcao, Rede, Tema


client = TestClient(app)


def test_criar_tema_rapido_apenas_nome_e_coordenador():
    db = SessionLocal()
    rede = f"tema_rap_{uuid.uuid4().hex[:6]}"
    try:
        db.add(
            Rede(
                id=rede,
                nome=f"Rede {rede}",
                ativa=True,
                periodo_inicio="2026-01-01",
                periodo_fim="2030-12-31",
            )
        )
        db.commit()

        tok = criar_jwt(
            {
                "sub": f"tema_{rede}@qaleph.test",
                "email": f"tema_{rede}@qaleph.test",
                "nome": "Admin Tema",
                "rede": rede,
                "papel": "comite_gestor",
                "plataforma": True,
            }
        )
        hdr = {"Authorization": f"Bearer {tok}"}

        resp = client.post(
            f"/api/planejamento/{rede}/temas",
            headers=hdr,
            json={"nome": "Saúde Única", "coordenador": ""},
        )
        assert resp.status_code == 201, resp.text
        dados = resp.json()
        assert dados["nome"] == "Saúde Única"
        assert uuid.UUID(str(dados["id"]))
        tema_id_uuid = str(dados["id"])
        assert dados["ods"] == []
        assert dados["politicas"] == []

        r_get = client.get(f"/api/planejamento/{rede}/temas/{tema_id_uuid}", headers=hdr)
        assert r_get.status_code == 200, r_get.text
        assert r_get.json()["nome"] == "Saúde Única"
        assert str(r_get.json()["id"]) == tema_id_uuid

        r_put = client.put(
            f"/api/planejamento/{rede}/temas/{tema_id_uuid}",
            headers=hdr,
            json={"coordenador": "Profa. Maria", "ods": [3]},
        )
        assert r_put.status_code == 200, r_put.text
        assert r_put.json()["coordenador"] == "Profa. Maria"
        assert r_put.json()["ods"] == [3]

        # Cria projeto vinculado por nome e outro por UUID, e renomeia o tema mantendo FKs intactas
        db.execute(
            text(
                "INSERT INTO diagnostico_ies (rede_id, ies, papel, is_coordenadora) VALUES (:r, 'UFG', 'coordenadora', TRUE) ON CONFLICT DO NOTHING"
            ),
            {"r": rede},
        )
        db.commit()

        r_proj_nome = client.post(
            f"/api/planejamento/{rede}/projetos",
            headers=hdr,
            json={
                "tema_id": "Saúde Única",
                "titulo": "Projeto via Nome",
                "coordenador": "Profa. Maria",
                "coordenador_cpf": "52998224725",
                "ies_executora": "UFG",
                # Declarações do coordenador exigidas ao criar projeto (Anexo X Cláusula Terceira)
                "declaracao_nacionalidade": True,
                "declaracao_saude": True,
                "declaracao_militar": True,
                "declaracao_eleitoral": True,
                "declaracao_sem_impedimento_saida": True,
                "declaracao_sem_restricao_cadin": True,
                "declaracao_adimplente_capes": True,
            },
        )
        assert r_proj_nome.status_code == 201, r_proj_nome.text
        assert str(r_proj_nome.json()["tema_id"]) == tema_id_uuid

        r_rename = client.put(
            f"/api/planejamento/{rede}/temas/{tema_id_uuid}",
            headers=hdr,
            json={"nome": "Saúde Única Renovada"},
        )
        assert r_rename.status_code == 200, r_rename.text
        assert r_rename.json()["nome"] == "Saúde Única Renovada"
        assert str(r_rename.json()["id"]) == tema_id_uuid

        # Projeto e Plano de Ação seguem vinculados ao mesmo UUID, com tema_nome sincronizado
        r_proj_get = client.get(
            f"/api/planejamento/{rede}/projetos/{r_proj_nome.json()['id']}",
            headers=hdr,
        )
        assert r_proj_get.status_code == 200, r_proj_get.text
        assert str(r_proj_get.json()["tema_id"]) == tema_id_uuid

        r_planos = client.get(
            f"/api/planejamento/{rede}/planos?tema_id={tema_id_uuid}", headers=hdr
        )
        assert r_planos.status_code == 200, r_planos.text
        planos = r_planos.json()
        assert len(planos) >= 1
        assert all(
            p["tema_nome"] == "Saúde Única Renovada" and str(p["tema_id"]) == tema_id_uuid
            for p in planos
        )
    finally:
        db.rollback()
        db.execute(text("DELETE FROM projeto WHERE rede_id = :r"), {"r": rede})
        db.query(PlanoAcao).filter(PlanoAcao.rede_id == rede).delete(synchronize_session=False)
        db.query(Tema).filter(Tema.rede_id == rede).delete(synchronize_session=False)
        for tbl in (
            "auditoria_mutacao",
            "auditoria_acesso_dados",
            "diagnostico_ies",
        ):
            db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede})
        db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede})
        db.commit()
        db.close()
