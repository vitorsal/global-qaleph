# -*- coding: utf-8 -*-
"""Testes unitários/integração do Passo 2.8: 17 novos endpoints de conformidade, metadados e LGPD."""

import uuid

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import BeneficiarioRede


def _auth_headers() -> dict[str, str]:
    token = criar_jwt(
        {
            "sub": "vitor_salgado@ufg.br",
            "email": "vitor_salgado@ufg.br",
            "papel": "comite_administrativo",
            "plataforma": True,
        }
    )
    return {"Authorization": f"Bearer {token}"}


class TestPasso28EndpointsConformidade:
    client = TestClient(app)
    headers = _auth_headers()
    rede_id = "gaia"

    def test_diagnostico_endpoints_conformidade(self):
        r1 = self.client.get(
            f"/api/diagnostico/{self.rede_id}/validar-composicao", headers=self.headers
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["rede_id"] == self.rede_id
        assert "atende_regra" in d1
        assert "regioes_distintas" in d1

        r2 = self.client.get(
            f"/api/diagnostico/{self.rede_id}/validar-notas-ppg", headers=self.headers
        )
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["rede_id"] == self.rede_id
        assert "limite_permitido" in d2

        r3 = self.client.get(f"/api/diagnostico/{self.rede_id}/progresso", headers=self.headers)
        assert r3.status_code == 200
        assert r3.json()["rede_id"] == self.rede_id

    def test_planejamento_porte_agregado(self):
        r = self.client.get(
            f"/api/planejamento/{self.rede_id}/porte-agregado", headers=self.headers
        )
        assert r.status_code == 200
        d = r.json()
        assert d["rede_id"] == self.rede_id
        assert d["porte_agregado_limitado"] <= 200

    def test_orcamento_teto_parametros_contrapartidas_e_subrubricas(self):
        r_sub = self.client.get("/api/orcamento/catalogo-subrubricas", headers=self.headers)
        assert r_sub.status_code == 200
        assert len(r_sub.json()) >= 26

        r_teto = self.client.get(f"/api/orcamento/{self.rede_id}/teto", headers=self.headers)
        assert r_teto.status_code == 200
        assert "teto_anual" in r_teto.json()
        assert "teto_total_4_anos" in r_teto.json()

        r_param = self.client.post(
            f"/api/orcamento/{self.rede_id}/parametros",
            json={"qtd_ies": 6, "porte_agregado_ppgs": 150, "valor_solicitado": 50_000_000.0},
            headers=self.headers,
        )
        assert r_param.status_code == 200
        assert r_param.json()["teto_anual"] == 21_000_000.0

        r_cov = self.client.get(
            f"/api/orcamento/{self.rede_id}/contrapartidas/cobertura", headers=self.headers
        )
        assert r_cov.status_code == 200
        assert "obrigatorias_nao_declaradas" in r_cov.json()

    def test_indicadores_cobertura_metas_ods_politica(self):
        r_14_5 = self.client.get(
            f"/api/indicadores/{self.rede_id}/cobertura-item-14-5", headers=self.headers
        )
        assert r_14_5.status_code == 200
        assert "atende_item_14_5" in r_14_5.json()

        r_marco = self.client.get(
            f"/api/indicadores/{self.rede_id}/cumprimento-metas/ano_2_intermediario",
            headers=self.headers,
        )
        assert r_marco.status_code == 200
        assert r_marco.json()["marco"] == "ano_2_intermediario"

        r_ods = self.client.get(f"/api/indicadores/{self.rede_id}/por-ods", headers=self.headers)
        assert r_ods.status_code == 200
        assert r_ods.json()["eixo"] == "ods"

        r_pol = self.client.get(
            f"/api/indicadores/{self.rede_id}/por-politica", headers=self.headers
        )
        assert r_pol.status_code == 200
        assert r_pol.json()["eixo"] == "politica"

    def test_metadados_enums_politicas_grandes_areas(self):
        r_enums = self.client.get("/api/metadados/enums", headers=self.headers)
        assert r_enums.status_code == 200
        assert r_enums.json()["total_enums"] >= 17
        assert "InstrumentoRepasseEnum" in r_enums.json()["enums"]

        r_pol = self.client.get("/api/metadados/politicas-publicas", headers=self.headers)
        assert r_pol.status_code == 200
        assert isinstance(r_pol.json(), list)

        r_ga = self.client.get("/api/metadados/grandes-areas", headers=self.headers)
        assert r_ga.status_code == 200
        assert isinstance(r_ga.json(), list)

    def test_lgpd_portabilidade_e_eliminacao(self):
        db = SessionLocal()
        ben_id = uuid.uuid4()
        try:
            ben = BeneficiarioRede(
                id=ben_id,
                rede_id=self.rede_id,
                nome="Titular Teste LGPD",
                ies="UFG",
                cpf_hash="a" * 64,
            )
            db.add(ben)
            db.commit()

            r_port = self.client.get(
                f"/api/lgpd/{self.rede_id}/beneficiarios/{ben_id}/portabilidade",
                headers=self.headers,
            )
            assert r_port.status_code == 200
            assert r_port.json()["nome"] == "Titular Teste LGPD"

            r_del = self.client.delete(
                f"/api/lgpd/{self.rede_id}/beneficiarios/{ben_id}/eliminacao",
                headers=self.headers,
            )
            assert r_del.status_code == 200
            assert r_del.json()["ok"] is True

            db.expire_all()
            ben_atual = db.query(BeneficiarioRede).filter(BeneficiarioRede.id == ben_id).first()
            assert ben_atual is not None
            assert ben_atual.nome == "TITULAR_ELIMINADO_LGPD"
            assert ben_atual.cpf_hash is None
        finally:
            db.query(BeneficiarioRede).filter(BeneficiarioRede.id == ben_id).delete()
            db.commit()
            db.close()
