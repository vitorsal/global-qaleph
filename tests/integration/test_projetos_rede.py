"""Testes unitários para Projetos da Rede (Anexo X, vigência, CPF e schemas)."""

import unittest
import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models.rede import Projeto, Tema
from app.schemas.planejamento import ProjetoCreate, ProjetoResponse, ProjetoUpdate


def test_projeto_schemas_datas_vazios_declaracao_saude_e_cpf_mascarado():
    ben_id = uuid.uuid4()
    arq_id = uuid.uuid4()
    criado = ProjetoCreate(
        tema="Tema Bio",
        nome="Projeto Genoma",
        ies="UFG",
        status="concluído",
        coordenador="Prof. Teste",
        coordenador_cpf="111.222.333-44",
        coordenador_beneficiario_id=str(ben_id),
        data_titulacao_doutorado="10/05/2018",
        regime_vinculo="efetivo_permanente",
        ppg_vinculado="Genética (1234)",
        declaracao_nacionalidade=True,
        declaracao_militar=True,
        declaracao_eleitoral=True,
        declaracao_sem_impedimento_saida=True,
        declaracao_sem_restricao_cadin=True,
        declaracao_adimplente_capes=True,
        declaracao_saude=True,
        vigencia_inicio="01/03/2026",
        vigencia_fim="2028-02-28",
        numero_auxpe="AUXPE-123/2026",
        arquivo_id=str(arq_id),
    )
    assert criado.tema_id == "Tema Bio"
    assert criado.titulo == "Projeto Genoma"
    assert criado.ies_executora == "UFG"
    assert criado.status == "concluido"
    assert criado.data_titulacao_doutorado == date(2018, 5, 10)
    assert criado.vigencia_inicio == date(2026, 3, 1)
    assert criado.vigencia_fim == date(2028, 2, 28)
    assert criado.coordenador_beneficiario_id == ben_id
    assert criado.arquivo_id == arq_id
    assert criado.declaracao_saude is True

    # CPF mascarado na edição é descartado de model_dump(exclude_unset=True) para preservar hash
    upd_mascarado = ProjetoUpdate(
        coordenador_cpf="***.***.***-**",
        vigencia_inicio="",
        coordenador_beneficiario_id="",
        arquivo_id="",
        status="suspenso",
    )
    dumped = upd_mascarado.model_dump(exclude_unset=True)
    assert "coordenador_cpf" not in dumped
    assert dumped["vigencia_inicio"] is None
    assert dumped["coordenador_beneficiario_id"] is None
    assert dumped["arquivo_id"] is None
    assert dumped["status"] == "suspenso"


def test_projeto_rejeita_declaracao_saude_false_e_vigencia_invertida():
    with pytest.raises(ValidationError):
        ProjetoCreate(tema_id="Tema", titulo="Proj", declaracao_saude=False)

    with pytest.raises(ValidationError):
        ProjetoCreate(
            tema_id="Tema",
            titulo="Proj",
            vigencia_inicio="2026-10-01",
            vigencia_fim="2026-09-01",
        )

    # ProjetoResponse não deve falhar ao serializar registro legado com declarações False
    resp = ProjetoResponse(
        id="p-legado",
        rede_id="gaia",
        tema_id="Tema",
        titulo="Legado",
        declaracao_saude=False,
    )
    assert resp.declaracao_saude is False


class TestProjetosRedeApi(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-proj-test",
                "email": "gestor.proj@ufg.br",
                "nome": "Gestor Projeto",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)
        self.criado_id = None
        self.tema_teste = f"Tema Teste Projeto {uuid.uuid4().hex[:8]}"
        self.ppg_codigo_teste = f"PPG-{uuid.uuid4().hex[:8]}"
        self.db.add(Tema(nome=self.tema_teste, rede_id=self.rede_id))
        self.db.execute(
            text(
                "INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg, nota_capes) "
                "VALUES (:r, :c, :ies, :n, :nota)"
            ),
            {
                "r": self.rede_id,
                "c": self.ppg_codigo_teste,
                "ies": "UFG",
                "n": "PPG Ecologia Teste",
                "nota": "6",
            },
        )
        self.db.commit()

    def tearDown(self):
        if self.criado_id:
            self.db.query(Projeto).filter(Projeto.id == self.criado_id).delete()
        self.db.query(Tema).filter(
            Tema.rede_id == self.rede_id,
            Tema.nome == self.tema_teste,
        ).delete()
        self.db.execute(
            text("DELETE FROM ppg_rede WHERE rede_id = :r AND codigo_ppg = :c"),
            {"r": self.rede_id, "c": self.ppg_codigo_teste},
        )
        self.db.commit()
        self.db.close()

    def test_post_e_put_projeto_persistem_elegibilidade_e_preservam_cpf_mascarado(self):
        payload = {
            "tema_id": self.tema_teste,
            "titulo": "Projeto Estratégico Anexo X",
            "ies_executora": "UFG",
            "coordenador": "Profa. Ana",
            "status": "ativo",
            "coordenador_cpf": "529.982.247-25",
            "data_titulacao_doutorado": "2015-08-20",
            "regime_vinculo": "efetivo_permanente",
            "ppg_vinculado": self.ppg_codigo_teste,
            "declaracao_nacionalidade": True,
            "declaracao_militar": True,
            "declaracao_eleitoral": True,
            "declaracao_sem_impedimento_saida": True,
            "declaracao_sem_restricao_cadin": True,
            "declaracao_adimplente_capes": True,
            "declaracao_saude": True,
            "vigencia_inicio": "01/02/2026",
            "vigencia_fim": "01/02/2030",
            "numero_auxpe": "888/2026",
        }
        r_post = self.client.post(
            f"/api/planejamento/{self.rede_id}/projetos",
            headers=self.headers,
            json=payload,
        )
        self.assertEqual(r_post.status_code, 201, r_post.text)
        body = r_post.json()
        self.criado_id = body["id"]
        self.assertEqual(body["regime_vinculo"], "efetivo_permanente")
        self.assertEqual(body["ppg_vinculado"], self.ppg_codigo_teste)
        self.assertEqual(body["numero_auxpe"], "888/2026")
        self.assertEqual(body["vigencia_inicio"], "2026-02-01")
        self.assertTrue(body["declaracao_saude"])
        # 5.5 (tarefa 85): só hash + 2 dígitos finais, exibidos na máscara.
        self.assertEqual(body["coordenador_cpf"], "***.***.***-25")

        proj_db = self.db.query(Projeto).filter(Projeto.id == self.criado_id).first()
        cpf_hash_original = proj_db.coordenador_cpf_hash
        self.assertEqual(len(cpf_hash_original), 64)
        self.assertEqual(proj_db.coordenador_cpf_final, "25")

        # PUT enviando CPF mascarado não deve apagar coordenador_cpf no banco
        r_put = self.client.put(
            f"/api/planejamento/{self.rede_id}/projetos/{self.criado_id}",
            headers=self.headers,
            json={
                "titulo": "Projeto Estratégico Atualizado",
                "coordenador_cpf": body["coordenador_cpf"],
                "numero_auxpe": "999/2026",
            },
        )
        self.assertEqual(r_put.status_code, 200, r_put.text)
        self.assertEqual(r_put.json()["titulo"], "Projeto Estratégico Atualizado")
        self.db.expire_all()
        proj_db_apos = self.db.query(Projeto).filter(Projeto.id == self.criado_id).first()
        self.assertEqual(proj_db_apos.coordenador_cpf_hash, cpf_hash_original)
