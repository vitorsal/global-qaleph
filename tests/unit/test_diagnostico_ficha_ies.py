"""Testes da Ficha Completa da IES (uf_sede, regiao derivada e municipio_sede)."""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import DiagnosticoIes, PainelConfig, Rede


client = TestClient(app)


def _headers_admin(rede: str) -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": f"ficha_{rede}@qaleph.test",
            "email": f"ficha_{rede}@qaleph.test",
            "nome": "Admin Ficha IES",
            "rede": rede,
            "papel": "comite_gestor",
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


def test_atualizar_ficha_completa_ies_uf_sede_cidade_e_recalculo_regiao():
    db = SessionLocal()
    rede = f"fi_ies_{uuid.uuid4().hex[:6]}"
    try:
        db.add(Rede(id=rede, nome=f"Rede {rede}", ativa=True))
        db.commit()
        db.add(
            PainelConfig(
                rede_id=rede,
                rede_nome=f"Rede {rede}",
                periodo_inicio="2026-01-01",
                periodo_fim="2030-12-31",
            )
        )
        db.commit()
        db.add(
            DiagnosticoIes(
                rede_id=rede,
                ies="UFG",
                papel="coordenadora",
                is_coordenadora=True,
            )
        )
        db.commit()

        hdr = _headers_admin(rede)
        resp = client.put(
            f"/api/diagnostico/{rede}/ies/UFG",
            headers=hdr,
            json={
                "nome_completo": "Universidade Federal de Goiás",
                "cnpj": "01.567.601/0001-43",
                "natureza_juridica": "PUBLICA_FEDERAL",
                "uf_sede": "GO",
                "municipio_sede": "Goiânia",
                "endereco_sede": "Av. Esperança, s/n, Câmpus Samambaia",
                "dirigente_maximo": "Angelita Pereira de Lima",
                "dirigente_cargo": "Reitora",
            },
        )
        assert resp.status_code == 200, resp.text
        dados = resp.json()
        assert dados["uf_sede"] == "GO"
        assert dados["uf"] == "GO"
        assert dados["municipio_sede"] == "Goiânia"
        assert dados["municipio"] == "Goiânia"
        assert dados["regiao"] == "CENTRO_OESTE"
        assert dados["cnpj"] == "01567601000143"
        assert dados["nome_completo"] == "Universidade Federal de Goiás"
        assert dados["natureza_juridica"] == "PUBLICA_FEDERAL"
        assert dados["endereco_sede"] == "Av. Esperança, s/n, Câmpus Samambaia"
        assert dados["dirigente_nome"] == "Angelita Pereira de Lima"
        assert dados["dirigente_cargo"] == "Reitora"

        # Ao trocar uf_sede mesmo enviando regiao antiga no payload, regiao deve recalcular
        resp2 = client.put(
            f"/api/diagnostico/{rede}/ies/UFG",
            headers=hdr,
            json={
                "uf_sede": "SP",
                "municipio_sede": "São Paulo",
                "regiao": "CENTRO_OESTE",
            },
        )
        assert resp2.status_code == 200, resp2.text
        dados2 = resp2.json()
        assert dados2["uf_sede"] == "SP"
        assert dados2["regiao"] == "SUDESTE"
        assert dados2["municipio_sede"] == "São Paulo"
    finally:
        db.rollback()
        for tbl in (
            "auditoria_mutacao",
            "auditoria_acesso_dados",
            "diagnostico_ies",
            "painel_config",
        ):
            db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede})
        db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede})
        db.commit()
        db.close()
