# -*- coding: utf-8 -*-
"""
test_producoes.py — Testes automatizados para a Dimensão:
Produção Intelectual e Tecnológica em modo de Gestão e Acompanhamento da Execução.
"""

import unittest

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import ProducaoIntelectual, Tema


class TestProducoesIntelectuais(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-producoes-test",
                "email": "gestor.producao@ufg.br",
                "nome": "Gestor de Produção Intelectual",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        # Garantir Tema base
        tema_existente = (
            self.db.query(Tema)
            .filter(Tema.rede_id == self.rede_id, Tema.nome == "TEMA-BIOTEC")
            .first()
        )
        if not tema_existente:
            novo_tema = Tema(
                nome="TEMA-BIOTEC",
                rede_id=self.rede_id,
                numero=1,
            )
            self.db.add(novo_tema)
            self.db.commit()

        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def limpar_banco(self):
        self.db.query(ProducaoIntelectual).filter(
            ProducaoIntelectual.rede_id == self.rede_id
        ).delete()
        self.db.commit()

    # ── 1. Cadastro Ilimitado (Sem Travas de Teto) ──────────────────────────

    def test_cadastro_ilimitado_mesma_ies(self):
        """Valida que não há limite de 3 produções por IES na fase de gestão."""
        for i in range(1, 6):
            payload = {
                "instituicao_id": "UFG",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "EXECUCAO_VIGENCIA",
                "categoria": "CIENTIFICA",
                "subtipo": "artigo",
                "titulo": f"Artigo Científico Internacional de Impacto #{i}",
                "possui_credito_capes": True,
                "registrado_lattes_inpi": True,
            }
            res = self.client.post(
                f"/api/producoes/{self.rede_id}", json=payload, headers=self.headers
            )
            self.assertEqual(res.status_code, 201, f"Falha ao cadastrar produção {i}: {res.text}")

        res_list = self.client.get(
            f"/api/producoes/{self.rede_id}?instituicao_id=UFG", headers=self.headers
        )
        self.assertEqual(res_list.status_code, 200)
        self.assertEqual(len(res_list.json()), 5)

    # ── 2. Validação de Enums e Campos Obrigatórios ──────────────────────────

    def test_validacao_enum_invalido(self):
        payload = {
            "instituicao_id": "USP",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "FASE_INVALIDA",
            "categoria": "CIENTIFICA",
            "titulo": "Pesquisa Genômica",
        }
        res = self.client.post(f"/api/producoes/{self.rede_id}", json=payload, headers=self.headers)
        self.assertEqual(res.status_code, 422)

        payload["fase_projeto"] = "EXECUCAO_VIGENCIA"
        payload["categoria"] = "CATEGORIA_INEXISTENTE"
        res = self.client.post(f"/api/producoes/{self.rede_id}", json=payload, headers=self.headers)
        self.assertEqual(res.status_code, 422)

    def test_titulo_obrigatorio_e_tamanho_minimo(self):
        payload = {
            "instituicao_id": "USP",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "EXECUCAO_VIGENCIA",
            "categoria": "TECNOLOGICA",
            "titulo": "A",  # Menor que min_length=2
        }
        res = self.client.post(f"/api/producoes/{self.rede_id}", json=payload, headers=self.headers)
        self.assertEqual(res.status_code, 422)

    # ── 3. CRUD Completo: Detalhes, Edição e Exclusão ────────────────────────

    def test_crud_producao_intelectual(self):
        payload = {
            "instituicao_id": "UNIFESP",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "EXECUCAO_VIGENCIA",
            "categoria": "TECNOLOGICA",
            "subtipo": "patente",
            "titulo": "Patente de Biossensor Eletroquímico para Diagnóstico Rápido",
            "is_destaque_impacto": True,
            "descricao": "Desenvolvimento conjunto com a Universidade do Porto.",
            "resultados_obtidos_esperados": "Protótipo funcional validado em laboratório.",
            "impactos_obtidos_esperados": "Redução de custos de triagem no SUS.",
            "agencias_fomentadoras": "CAPES, FAPESP",
            "possui_credito_capes": True,
            "registrado_lattes_inpi": True,
        }
        res = self.client.post(f"/api/producoes/{self.rede_id}", json=payload, headers=self.headers)
        self.assertEqual(res.status_code, 201)
        criada = res.json()
        producao_id = criada["id"]
        self.assertEqual(criada["titulo"], payload["titulo"])
        self.assertTrue(criada["possui_credito_capes"])
        self.assertTrue(criada["registrado_lattes_inpi"])
        self.assertTrue(criada["is_destaque_impacto"])

        # Obter por ID
        res_get = self.client.get(
            f"/api/producoes/{self.rede_id}/{producao_id}", headers=self.headers
        )
        self.assertEqual(res_get.status_code, 200)
        self.assertEqual(res_get.json()["id"], producao_id)

        # Atualizar
        update_payload = {
            "titulo": "Patente Atualizada: Biossensor Eletroquímico v2",
            "subtipo": "software",
        }
        res_put = self.client.put(
            f"/api/producoes/{self.rede_id}/{producao_id}",
            json=update_payload,
            headers=self.headers,
        )
        self.assertEqual(res_put.status_code, 200)
        self.assertEqual(
            res_put.json()["titulo"], "Patente Atualizada: Biossensor Eletroquímico v2"
        )
        self.assertEqual(res_put.json()["subtipo"], "software")

        # Deletar
        res_del = self.client.delete(
            f"/api/producoes/{self.rede_id}/{producao_id}", headers=self.headers
        )
        self.assertEqual(res_del.status_code, 204)

        # Confirmar remoção
        res_check = self.client.get(
            f"/api/producoes/{self.rede_id}/{producao_id}", headers=self.headers
        )
        self.assertEqual(res_check.status_code, 404)

    # ── 4. Filtros de Listagem ──────────────────────────────────────────────

    def test_filtros_listagem(self):
        # Cadastrar 1 diagnóstico e 2 execução
        p1 = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "DIAGNOSTICO_2017_2024",
            "categoria": "CIENTIFICA",
            "titulo": "Produção Histórica 2018",
            "possui_credito_capes": False,
        }
        p2 = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "EXECUCAO_VIGENCIA",
            "categoria": "TECNOLOGICA",
            "titulo": "Patente Execução 2026",
            "possui_credito_capes": True,
        }
        p3 = {
            "instituicao_id": "USP",
            "tema_id": "TEMA-BIOTEC",
            "fase_projeto": "EXECUCAO_VIGENCIA",
            "categoria": "IMPACTO_SOCIEDADE",
            "titulo": "Tecnologia Social Quilombola",
            "is_destaque_impacto": True,
            "possui_credito_capes": True,
        }
        self.client.post(f"/api/producoes/{self.rede_id}", json=p1, headers=self.headers)
        self.client.post(f"/api/producoes/{self.rede_id}", json=p2, headers=self.headers)
        self.client.post(f"/api/producoes/{self.rede_id}", json=p3, headers=self.headers)

        # Filtrar por fase
        res_diag = self.client.get(
            f"/api/producoes/{self.rede_id}?fase_projeto=DIAGNOSTICO_2017_2024",
            headers=self.headers,
        )
        self.assertEqual(len(res_diag.json()), 1)
        self.assertEqual(res_diag.json()[0]["titulo"], "Produção Histórica 2018")

        # Filtrar por categoria
        res_cat = self.client.get(
            f"/api/producoes/{self.rede_id}?categoria=TECNOLOGICA", headers=self.headers
        )
        self.assertEqual(len(res_cat.json()), 1)
        self.assertEqual(res_cat.json()[0]["titulo"], "Patente Execução 2026")

        # Filtrar por destaque de impacto
        res_dest = self.client.get(
            f"/api/producoes/{self.rede_id}?is_destaque_impacto=true", headers=self.headers
        )
        self.assertEqual(len(res_dest.json()), 1)
        self.assertEqual(res_dest.json()[0]["titulo"], "Tecnologia Social Quilombola")

        # Filtrar por crédito capes
        res_cred = self.client.get(
            f"/api/producoes/{self.rede_id}?possui_credito_capes=true", headers=self.headers
        )
        self.assertEqual(len(res_cred.json()), 2)

    # ── 5. Métricas e Auditoria de Conformidade (Estatísticas) ────────────────

    def test_estatisticas_conformidade_capes(self):
        # Inserir:
        # 2 produções no DIAGNÓSTICO (sem exigir crédito capes)
        # 4 produções na EXECUÇÃO: 3 com crédito capes (75%), 2 no Lattes/INPI, 1 destaque de impacto
        itens = [
            # Diagnóstico
            {
                "instituicao_id": "UFG",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "DIAGNOSTICO_2017_2024",
                "categoria": "CIENTIFICA",
                "titulo": "Artigo Base 1",
                "possui_credito_capes": False,
                "registrado_lattes_inpi": True,
            },
            {
                "instituicao_id": "USP",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "DIAGNOSTICO_2017_2024",
                "categoria": "DIVULGACAO",
                "titulo": "Podcast Científico 2020",
                "possui_credito_capes": False,
                "registrado_lattes_inpi": False,
            },
            # Execução
            {
                "instituicao_id": "UFG",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "EXECUCAO_VIGENCIA",
                "categoria": "CIENTIFICA",
                "titulo": "Artigo Internacional Nature",
                "possui_credito_capes": True,
                "registrado_lattes_inpi": True,
                "is_destaque_impacto": True,
            },
            {
                "instituicao_id": "USP",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "EXECUCAO_VIGENCIA",
                "categoria": "TECNOLOGICA",
                "titulo": "Patente de Bioproduto",
                "possui_credito_capes": True,
                "registrado_lattes_inpi": True,
            },
            {
                "instituicao_id": "UNIFESP",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "EXECUCAO_VIGENCIA",
                "categoria": "IMPACTO_SOCIEDADE",
                "titulo": "Protocolo Clínico COVID Longa",
                "possui_credito_capes": True,
                "registrado_lattes_inpi": False,
            },
            {
                "instituicao_id": "UFG",
                "tema_id": "TEMA-BIOTEC",
                "fase_projeto": "EXECUCAO_VIGENCIA",
                "categoria": "CIENTIFICA",
                "titulo": "Preprint sem menção à CAPES",
                "possui_credito_capes": False,
                "registrado_lattes_inpi": False,
            },
        ]

        for item in itens:
            r = self.client.post(f"/api/producoes/{self.rede_id}", json=item, headers=self.headers)
            self.assertEqual(r.status_code, 201)

        res = self.client.get(f"/api/producoes/{self.rede_id}/estatisticas", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        stats = res.json()

        self.assertEqual(stats["rede_id"], self.rede_id)
        self.assertEqual(stats["total_producoes"], 6)

        # Fases
        self.assertEqual(stats["por_fase"]["DIAGNOSTICO_2017_2024"], 2)
        self.assertEqual(stats["por_fase"]["EXECUCAO_VIGENCIA"], 4)

        # Categorias
        self.assertEqual(stats["por_categoria"]["CIENTIFICA"], 3)
        self.assertEqual(stats["por_categoria"]["TECNOLOGICA"], 1)
        self.assertEqual(stats["por_categoria"]["IMPACTO_SOCIEDADE"], 1)
        self.assertEqual(stats["por_categoria"]["DIVULGACAO"], 1)

        # Destaques e Lattes
        self.assertEqual(stats["total_destaque_impacto"], 1)
        self.assertEqual(stats["total_registrado_lattes_inpi"], 3)

        # Conformidade de Crédito CAPES na fase de execução: 3 de 4 = 75.0%
        self.assertEqual(stats["total_execucao"], 4)
        self.assertEqual(stats["execucao_com_credito_capes"], 3)
        self.assertEqual(stats["percentual_credito_capes_execucao"], 75.0)


class TestProducaoCientificaLegacySchema(unittest.TestCase):
    """Testes unitários de validação Pydantic v2 para a coleção 'producao_cientifica'."""

    def _payload_valido(self, **overrides):
        base = {
            "ies": "UFG",
            "tema_rede": "1",
            "tipo": "Artigo em periódico indexado",
            "titulo": "Biodiversidade e cooperação internacional no Cerrado",
            "ano": 2024,
            "veiculo": "Nature Sustainability",
            "issn_isbn": "2398-9629",
            "doi": "10.1038/s41893-024-00001-1",
            "coautores_estrangeiros": "Dr. John Smith, University of Oxford, Reino Unido",
            "destaque_impacto_sociedade": "Sim",
            "fomentadoras": "CAPES (Código 001)",
        }
        base.update(overrides)
        return base

    def test_payload_valido_e_extra_allow(self):
        from app.schemas.producoes import ProducaoCientificaLegacyCreate

        modelo = ProducaoCientificaLegacyCreate.model_validate(
            self._payload_valido(campo_extra_legado="preservado")
        )
        self.assertEqual(modelo.ies, "UFG")
        self.assertEqual(modelo.ano, 2024)
        self.assertEqual(modelo.doi, "10.1038/s41893-024-00001-1")
        self.assertEqual(modelo.campo_extra_legado, "preservado")

    def test_retrocompatibilidade_aliases_legados(self):
        from app.schemas.producoes import ProducaoCientificaLegacyCreate

        legado = {
            "instituicao_id": "USP",
            "tema_id": "2",
            "tipo": "artigo",
            "titulo": "One Health surveillance in South America",
            "ano": "2023",
            "fonte": "The Lancet Regional Health",
            "coautores_internacionais": "Dra. Marie Curie, Sorbonne Université, França",
            "doi": "https://doi.org/10.1016/j.lana.2023.0001",
            "issn_isbn": "978-3-16-148410-0",
        }
        modelo = ProducaoCientificaLegacyCreate.model_validate(legado)
        self.assertEqual(modelo.ies, "USP")
        self.assertEqual(modelo.tema_rede, "2")
        self.assertEqual(modelo.tipo, "Artigo em periódico indexado")
        self.assertEqual(modelo.veiculo, "The Lancet Regional Health")
        self.assertEqual(modelo.ano, 2023)

    def test_rejeita_tipo_invalido_e_ano_fora_do_intervalo(self):
        from pydantic import ValidationError

        from app.schemas.producoes import ProducaoCientificaLegacyCreate

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(
                self._payload_valido(tipo="Tipo Inexistente")
            )

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(self._payload_valido(ano=2016))

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(self._payload_valido(ano=2032))

    def test_valida_doi_issn_registro_e_coautores(self):
        from pydantic import ValidationError

        from app.schemas.producoes import ProducaoCientificaLegacyCreate

        # Patente com registro alfanumérico INPI válido
        patente = ProducaoCientificaLegacyCreate.model_validate(
            self._payload_valido(
                tipo="Patente / Registro de propriedade intelectual",
                veiculo="INPI",
                issn_isbn="BR 10 2024 000123-4",
                doi="",
            )
        )
        self.assertEqual(patente.issn_isbn, "BR 10 2024 000123-4")
        self.assertIsNone(patente.doi)

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(self._payload_valido(doi="doi-invalido"))

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(self._payload_valido(issn_isbn="abc"))

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(
                self._payload_valido(coautores_estrangeiros="abc")
            )

        with self.assertRaises(ValidationError):
            ProducaoCientificaLegacyCreate.model_validate(self._payload_valido(veiculo="   "))


if __name__ == "__main__":
    unittest.main()
