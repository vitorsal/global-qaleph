# -*- coding: utf-8 -*-
"""
test_impacto.py — Testes automatizados para a Dimensão:
Setor Não Acadêmico e Impacto Social/Tecnológico e Plano de Comunicação.
"""

import unittest

from fastapi.testclient import TestClient

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    ParceiroNaoAcademico,
    PlanoAcao,
    ProducaoImpactoSociedade,
    Tema,
)


class TestImpacto(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-impacto-test",
                "email": "gestor.impacto@ufg.br",
                "nome": "Gestor de Impacto",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        # Garantir Tema base para os testes
        tema_existente = (
            self.db.query(Tema)
            .filter(Tema.rede_id == self.rede_id, Tema.nome == "TEMA-INOVACAO")
            .first()
        )
        if not tema_existente:
            novo_tema = Tema(
                nome="TEMA-INOVACAO",
                rede_id=self.rede_id,
                numero=1,
            )
            self.db.add(novo_tema)
            self.db.commit()

        # Limpeza prévia
        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def limpar_banco(self):
        self.db.query(ProducaoImpactoSociedade).filter(
            ProducaoImpactoSociedade.rede_id == self.rede_id
        ).delete()
        self.db.query(ParceiroNaoAcademico).filter(
            ParceiroNaoAcademico.rede_id == self.rede_id
        ).delete()
        self.db.query(PlanoAcao).filter(
            PlanoAcao.rede_id == self.rede_id,
            PlanoAcao.titulo.like("%Teste Impacto%"),
        ).delete()
        self.db.commit()

    # ── 1. Cadastro de Parcerias Estratégicas Não Acadêmicas ────────────────

    def test_criar_parceiro_nao_academico_sem_anexo(self):
        payload = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-INOVACAO",
            "nome_entidade": "Parque Tecnológico Samambaia / Empresa BioTech",
            "tipo_entidade": "EMPRESA",
            "justificativa": "Cooperação para desenvolvimento de biofármacos e transferência de tecnologia.",
            "data_inicio": "2024-02-15",
        }
        res = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros", json=payload, headers=self.headers
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["instituicao_id"], "UFG")
        from app.models.rede import Tema

        tema_inov = (
            self.db.query(Tema)
            .filter(Tema.rede_id == self.rede_id, Tema.nome == "TEMA-INOVACAO")
            .first()
        )
        self.assertIsNotNone(tema_inov)
        self.assertEqual(data["tema_id"], str(tema_inov.id))
        self.assertEqual(data["nome_entidade"], "Parque Tecnológico Samambaia / Empresa BioTech")
        self.assertEqual(data["tipo_entidade"], "EMPRESA")
        self.assertIn("id", data)

    def test_parceiro_persiste_eixos_pais_e_internacional(self):
        payload = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-INOVACAO",
            "nome_entidade": "Academia de Letras",
            "tipo_entidade": "INSTITUICAO_CULTURAL",
            "eixos_atuacao": ["economia_criativa", "extensao", "extensao"],
            "justificativa": "Feiras do livro e fomento à cultura leitora.",
            "pais": "Portugal",
            "is_internacional": False,
            "instrumento_formalizacao": "ACT",
        }
        res = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros", json=payload, headers=self.headers
        )
        self.assertEqual(res.status_code, 201, res.text)
        data = res.json()
        self.assertEqual(data["tipo_entidade"], "INSTITUICAO_CULTURAL")
        self.assertEqual(data["eixos_atuacao"], ["economia_criativa", "extensao"])
        self.assertEqual(data["pais"], "Portugal")
        self.assertTrue(data["is_internacional"])  # sede fora do Brasil ⇒ internacional
        self.assertEqual(data["instrumento_formalizacao"], "ACT")

        # Organismo internacional no Brasil mantém a flag informada
        res_up = self.client.put(
            f"/api/impacto/{self.rede_id}/parceiros/{data['id']}",
            json={"pais": "Brasil", "is_internacional": True, "eixos_atuacao": ["pesquisa"]},
            headers=self.headers,
        )
        self.assertEqual(res_up.status_code, 200, res_up.text)
        self.assertTrue(res_up.json()["is_internacional"])
        self.assertEqual(res_up.json()["eixos_atuacao"], ["pesquisa"])

        # Eixo fora do Anexo III é rejeitado
        payload["eixos_atuacao"] = ["marketing"]
        res_inv = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros", json=payload, headers=self.headers
        )
        self.assertEqual(res_inv.status_code, 422)

    def test_parceiro_tipo_entidade_invalido_rejeitado(self):
        payload_invalido = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-INOVACAO",
            "nome_entidade": "Entidade Desconhecida",
            "tipo_entidade": "TIPO_INEXISTENTE",
            "justificativa": "Justificativa de teste com tamanho adequado.",
        }
        res = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros", json=payload_invalido, headers=self.headers
        )
        self.assertEqual(res.status_code, 422)

    def test_listar_e_atualizar_parceiros(self):
        p1 = {
            "instituicao_id": "UFG",
            "tema_id": "TEMA-INOVACAO",
            "nome_entidade": "Secretaria de Ciência e Tecnologia de Goiás",
            "tipo_entidade": "GOVERNO",
            "justificativa": "Políticas públicas estaduais e fomento à inovação aberta.",
        }
        p2 = {
            "instituicao_id": "USP",
            "tema_id": "TEMA-INOVACAO",
            "nome_entidade": "Fundação SOS Mata Atlântica",
            "tipo_entidade": "TERCEIRO_SETOR",
            "justificativa": "Ações integradas com a sociedade civil para preservação ambiental.",
        }
        res1 = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros", json=p1, headers=self.headers
        )
        self.assertEqual(res1.status_code, 201)
        self.client.post(f"/api/impacto/{self.rede_id}/parceiros", json=p2, headers=self.headers)

        # Filtro por tipo
        res_filtro = self.client.get(
            f"/api/impacto/{self.rede_id}/parceiros?tipo_entidade=GOVERNO", headers=self.headers
        )
        self.assertEqual(res_filtro.status_code, 200)
        self.assertEqual(len(res_filtro.json()), 1)
        self.assertEqual(
            res_filtro.json()[0]["nome_entidade"], "Secretaria de Ciência e Tecnologia de Goiás"
        )

        # Atualização
        pid = res1.json()["id"]
        res_update = self.client.put(
            f"/api/impacto/{self.rede_id}/parceiros/{pid}",
            json={"status": "concluido"},
            headers=self.headers,
        )
        self.assertEqual(res_update.status_code, 200)
        self.assertEqual(res_update.json()["status"], "encerrada")  # alias legado normalizado

    def test_parceiro_ano_derivado_e_validacao_datas(self):
        res_inv = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros",
            json={
                "instituicao_id": "UFG",
                "tema_id": "TEMA-INOVACAO",
                "nome_entidade": "Instituto Teste Datas",
                "tipo_entidade": "POLO_DESENVOLVIMENTO",
                "justificativa": "Parceria de teste com datas invertidas.",
                "data_inicio": "2026-06-01",
                "data_fim": "2026-05-01",
            },
            headers=self.headers,
        )
        self.assertEqual(res_inv.status_code, 422)

        res_ok = self.client.post(
            f"/api/impacto/{self.rede_id}/parceiros",
            json={
                "instituicao_id": "UFG",
                "tema_id": "TEMA-INOVACAO",
                "nome_entidade": "Polo de Desenvolvimento Regional",
                "tipo_entidade": "polo_desenvolvimento",
                "justificativa": "Parceria de desenvolvimento tecnológico regional.",
                "data_inicio": "2026-06-01",
                "data_fim": "",
            },
            headers=self.headers,
        )
        self.assertEqual(res_ok.status_code, 201, res_ok.text)
        self.assertEqual(res_ok.json()["tipo_entidade"], "POLO_DESENVOLVIMENTO")
        self.assertEqual(res_ok.json()["ano"], 2026)
        self.assertIsNone(res_ok.json()["data_fim"])

    # ── 2. Produção Intelectual e Tecnológica de Impacto (Registros Ilimitados) ──

    def test_registro_livre_e_ilimitado_de_producoes_por_ies(self):
        ies = "UFG"

        # 1ª produção - OK
        p1 = {
            "instituicao_id": ies,
            "titulo": "Patente de Biossensor para Dengue",
            "tipo_producao": "patente",
            "impacto_gerado": "Licenciamento e aplicação no SUS com redução de custos diagnósticos.",
            "nome_parceiro": "Empresa BioTech",
        }
        res1 = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p1, headers=self.headers
        )
        self.assertEqual(res1.status_code, 201)
        self.assertEqual(res1.json()["titulo"], "Patente de Biossensor para Dengue")
        self.assertEqual(
            res1.json()["impacto_gerado"],
            "Licenciamento e aplicação no SUS com redução de custos diagnósticos.",
        )
        self.assertEqual(res1.json()["nome_parceiro"], "Empresa BioTech")

        # 2ª produção - OK
        p2 = {
            "instituicao_id": ies,
            "titulo": "Software de Gestão Hídrica Comunitária",
            "tipo_producao": "software",
            "impacto_gerado": "Adotado por 15 municípios da bacia hidrográfica do Araguaia.",
        }
        res2 = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p2, headers=self.headers
        )
        self.assertEqual(res2.status_code, 201)

        # 3ª produção - OK
        p3 = {
            "instituicao_id": ies,
            "titulo": "Diretriz Técnica para Agricultura Familiar de Baixo Carbono",
            "tipo_producao": "relatorio_tecnico",
            "impacto_gerado": "Implementado pela EMATER impactando mais de 500 produtores rurais.",
        }
        res3 = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p3, headers=self.headers
        )
        self.assertEqual(res3.status_code, 201)

        # 4ª produção para a MESMA IES: em modo de Acompanhamento e Gestão, DEVE ter sucesso (201)
        p4 = {
            "instituicao_id": ies,
            "titulo": "4ª Produção sem Trava Numérica",
            "tipo_producao": "patente",
            "impacto_gerado": "Impacto tecnológico adicional registrado em fase de acompanhamento da rede.",
        }
        res4 = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p4, headers=self.headers
        )
        self.assertEqual(res4.status_code, 201)
        self.assertIn("id", res4.json())

        # 5ª produção para a MESMA IES: também permitida com sucesso (201)
        p5 = {
            "instituicao_id": ies,
            "titulo": "5ª Produção Livre",
            "tipo_producao": "software",
            "impacto_gerado": "Registro ilimitado de produções e impactos gerados pela IES.",
            "tema_id": "",
            "parceiro_id": "",
            "arquivo_id": "",
        }
        res5 = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p5, headers=self.headers
        )
        self.assertEqual(res5.status_code, 201)
        self.assertIsNone(res5.json()["tema_id"])
        self.assertIsNone(res5.json()["parceiro_id"])
        self.assertIsNone(res5.json()["arquivo_id"])

        # Outra IES (ex: 'USP') também cadastra normalmente
        p_outra_ies = {
            "instituicao_id": "USP",
            "titulo": "Plataforma de Monitoramento da Qualidade do Ar",
            "tipo_producao": "software",
            "impacto_gerado": "Integrado à CETESB gerando dados abertos para a população de SP.",
        }
        res_outra = self.client.post(
            f"/api/impacto/{self.rede_id}/producoes", json=p_outra_ies, headers=self.headers
        )
        self.assertEqual(res_outra.status_code, 201)

    def test_consulta_consolidada_da_rede(self):
        # Cadastra 4 produções na UFG (mais do que a antiga trava de 3)
        for i in range(4):
            self.client.post(
                f"/api/impacto/{self.rede_id}/producoes",
                json={
                    "instituicao_id": "UFG",
                    "titulo": f"Produção UFG {i}",
                    "tipo_producao": "tecnica",
                    "impacto_gerado": f"Descrição do impacto gerado UFG {i}.",
                },
                headers=self.headers,
            )

        self.client.post(
            f"/api/impacto/{self.rede_id}/producoes",
            json={
                "instituicao_id": "USP",
                "titulo": "Produção USP 1",
                "tipo_producao": "patente",
                "impacto_gerado": "Descrição do impacto gerado USP 1.",
            },
            headers=self.headers,
        )

        res = self.client.get(f"/api/impacto/{self.rede_id}/consolidado", headers=self.headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["total_producoes_cadastradas"], 5)
        self.assertGreaterEqual(data["total_ies_ativas"], 2)

        # Validação do item por IES
        item_ufg = next(p for p in data["por_ies"] if p["instituicao_id"] == "UFG")
        self.assertEqual(item_ufg["total_cadastradas"], 4)

    # ── 3. Plano de Comunicação e Transferência de Conhecimento ─────────────

    def test_plano_acao_comunicacao_e_transferencia_conhecimento(self):
        # 1. Criação de ação com os campos de comunicação e transferência
        payload_plano = {
            "tema_nome": "TEMA-INOVACAO",
            "titulo": "Teste Impacto - Ação de Divulgação e TT",
            "descricao": "Plano integrado de comunicação e inovação",
            "progresso": 85,
            "estrategias_comunicacao_externa": "Podcasts de divulgação científica e portal de transparência com acesso aberto.",
            "mecanismos_transferencia_conhecimento": "Núcleo de Inovação Tecnológica (NIT), licenciamento de patentes e incubação de startups.",
        }
        res_create = self.client.post(
            f"/api/planejamento/{self.rede_id}/planos", json=payload_plano, headers=self.headers
        )
        self.assertEqual(res_create.status_code, 201)
        data_create = res_create.json()
        self.assertEqual(
            data_create["estrategias_comunicacao_externa"],
            "Podcasts de divulgação científica e portal de transparência com acesso aberto.",
        )
        self.assertEqual(
            data_create["mecanismos_transferencia_conhecimento"],
            "Núcleo de Inovação Tecnológica (NIT), licenciamento de patentes e incubação de startups.",
        )

        # 2. Atualização dos campos via PUT
        plano_id = data_create["id"]
        payload_update = {
            "estrategias_comunicacao_externa": "Divulgação atualizada via redes sociais e imprensa internacional.",
        }
        res_update = self.client.put(
            f"/api/planejamento/{self.rede_id}/planos/{plano_id}",
            json=payload_update,
            headers=self.headers,
        )
        self.assertEqual(res_update.status_code, 200)
        self.assertEqual(
            res_update.json()["estrategias_comunicacao_externa"],
            "Divulgação atualizada via redes sociais e imprensa internacional.",
        )
        # O mecanismo deve ter sido preservado
        self.assertIn(
            "Núcleo de Inovação Tecnológica",
            res_update.json()["mecanismos_transferencia_conhecimento"],
        )


if __name__ == "__main__":
    unittest.main()
