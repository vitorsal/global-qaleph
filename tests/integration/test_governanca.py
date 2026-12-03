# -*- coding: utf-8 -*-
"""
test_governanca.py — Testes automatizados para a Dimensão:
Governança e Gestão da Rede (Comitês, Membros, Instrumentos e Marcos dos 5 Anos).
"""

import unittest
from datetime import date, timedelta

from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    AcaoComunicacao,
    ComiteRede,
    DiagnosticoIes,
    MarcoGovernanca,
    MembroComite,
    PlanoGovernanca,
    Rede,
)
from app.schemas.governanca import (
    MarcoGovernancaCreate,
    MembroComiteCreate,
    PapelComiteEnum,
    StatusEntregaEnum,
    TipoComiteEnum,
    TipoMarcoEnum,
)


class TestGovernanca(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "demo"
        token = criar_jwt(
            {
                "sub": "admin-governanca-test",
                "email": "gestor.governanca@ufg.br",
                "nome": "Gestor de Governança",
                "plataforma": True,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

        # Garantir IES Coordenadora (UFG) e IES Associadas (USP, IF GOIANO)
        from sqlalchemy import text as sql_text

        for ies_sigla, is_coord in (("UFG", True), ("USP", False), ("IF GOIANO", False)):
            self.db.execute(
                sql_text(
                    "INSERT INTO diagnostico_ies (ies, rede_id, is_coordenadora, possui_centro_idiomas, "
                    "possui_unidade_relacoes_internacionais, homologada_resultado_final) "
                    "VALUES (:ies, :r, :coord, false, false, false) ON CONFLICT DO NOTHING"
                ),
                {"ies": ies_sigla, "r": self.rede_id, "coord": is_coord},
            )
        self.db.commit()
        self.configurar_ies()
        self.limpar_banco()

    def tearDown(self):
        self.limpar_banco()
        self.db.close()

    def configurar_ies(self):
        # IES Coordenadora
        coord = (
            self.db.query(DiagnosticoIes)
            .filter(
                DiagnosticoIes.rede_id == self.rede_id,
                DiagnosticoIes.ies == "UFG",
            )
            .first()
        )
        if not coord:
            coord = DiagnosticoIes(
                rede_id=self.rede_id,
                ies="UFG",
                is_coordenadora=True,
                papel="coordenadora",
            )
            self.db.add(coord)
        else:
            coord.is_coordenadora = True
            coord.papel = "coordenadora"

        # IES Associada
        assoc = (
            self.db.query(DiagnosticoIes)
            .filter(
                DiagnosticoIes.rede_id == self.rede_id,
                DiagnosticoIes.ies == "USP",
            )
            .first()
        )
        if not assoc:
            assoc = DiagnosticoIes(
                rede_id=self.rede_id,
                ies="USP",
                is_coordenadora=False,
                papel="associada",
            )
            self.db.add(assoc)
        else:
            assoc.is_coordenadora = False
            assoc.papel = "associada"

        self.db.commit()

    def limpar_banco(self):
        self.db.query(AcaoComunicacao).filter(AcaoComunicacao.rede_id == self.rede_id).delete()
        self.db.query(MembroComite).delete()
        self.db.query(ComiteRede).filter(ComiteRede.rede_id == self.rede_id).delete()
        self.db.query(PlanoGovernanca).filter(PlanoGovernanca.rede_id == self.rede_id).delete()
        self.db.query(MarcoGovernanca).filter(MarcoGovernanca.rede_id == self.rede_id).delete()
        self.db.commit()

    # ── 1. Comitês e Regra de Presidência ───────────────────────────────────

    def test_regra_presidencia_comite_gestor(self):
        """No Comitê Gestor, a presidência é exclusiva da IES Coordenadora (UFG)."""
        # Criar Comitê Gestor
        comite_res = self.client.post(
            f"/api/governanca/{self.rede_id}/comites",
            json={"tipo_comite": "GESTOR", "descricao": "Comitê Gestor da Rede Global"},
            headers=self.headers,
        )
        self.assertEqual(comite_res.status_code, 201)
        comite_id = comite_res.json()["id"]

        # 1. Tentar indicar membro da USP (associada) como PRESIDENTE -> DEVE falhar (422)
        membro_invalido = {
            "instituicao_id": "USP",
            "nome_representante": "Prof. Dr. Associado USP",
            "cargo_institucional": "Pró-Reitor de Pós-Graduação",
            "papel_comite": "PRESIDENTE",
            "email": "prpg@usp.br",
        }
        res_fail = self.client.post(
            f"/api/governanca/{self.rede_id}/comites/{comite_id}/membros",
            json=membro_invalido,
            headers=self.headers,
        )
        self.assertEqual(res_fail.status_code, 422)
        self.assertIn("privativa da Instituição Coordenadora da Rede", res_fail.json()["detail"])

        # 2. Indicar membro da UFG (coordenadora) como PRESIDENTE -> DEVE suceder (201)
        membro_valido = {
            "instituicao_id": "UFG",
            "nome_representante": "Prof. Dra. Coordenadora Geral UFG",
            "cargo_institucional": "Pró-Reitora de Pós-Graduação",
            "papel_comite": "PRESIDENTE",
            "email": "prpg@ufg.br",
        }
        res_ok = self.client.post(
            f"/api/governanca/{self.rede_id}/comites/{comite_id}/membros",
            json=membro_valido,
            headers=self.headers,
        )
        self.assertEqual(res_ok.status_code, 201)
        membro_id = res_ok.json()["id"]

        # 3. Tentar indicar segundo PRESIDENTE no mesmo comitê -> DEVE falhar (422)
        res_segundo_pres = self.client.post(
            f"/api/governanca/{self.rede_id}/comites/{comite_id}/membros",
            json=membro_valido,
            headers=self.headers,
        )
        self.assertEqual(res_segundo_pres.status_code, 422)
        self.assertIn("já possui um Presidente designado", res_segundo_pres.json()["detail"])

        # 4. Membro da USP pode entrar como MEMBRO_PRO_REITORIA ou MEMBRO_RI
        membro_membro = {
            "instituicao_id": "USP",
            "nome_representante": "Prof. Dr. Representante USP",
            "cargo_institucional": "Secretário de Relações Internacionais",
            "papel_comite": "MEMBRO_RI",
            "email": "ri@usp.br",
        }
        res_membro = self.client.post(
            f"/api/governanca/{self.rede_id}/comites/{comite_id}/membros",
            json=membro_membro,
            headers=self.headers,
        )
        self.assertEqual(res_membro.status_code, 201)

        # 5. Listar comitês e verificar composição
        res_list = self.client.get(f"/api/governanca/{self.rede_id}/comites", headers=self.headers)
        self.assertEqual(res_list.status_code, 200)
        comites = res_list.json()
        self.assertEqual(len(comites), 1)
        self.assertEqual(len(comites[0]["membros"]), 2)

        # 6. Remover membro
        res_del = self.client.delete(
            f"/api/governanca/{self.rede_id}/comites/{comite_id}/membros/{membro_id}",
            headers=self.headers,
        )
        self.assertEqual(res_del.status_code, 204)

    def test_pydantic_validator_presidencia(self):
        """Validação Pydantic direta do schema MembroComiteCreate."""
        with self.assertRaises(ValidationError):
            MembroComiteCreate(
                instituicao_id="USP",
                nome_representante="Teste",
                papel_comite=PapelComiteEnum.PRESIDENTE,
                tipo_comite=TipoComiteEnum.GESTOR,
                is_coordenadora=False,
            )

    # ── 2. Instrumentos de Gestão (Plano de Governança 1:1) ─────────────────

    def test_plano_governanca_crud(self):
        # 1. Obter inicial (cria vazio)
        res_get = self.client.get(f"/api/governanca/{self.rede_id}/plano", headers=self.headers)
        self.assertEqual(res_get.status_code, 200)
        plano = res_get.json()
        self.assertEqual(plano["rede_id"], self.rede_id)

        # 2. Atualizar instrumentos qualitativos
        payload_update = {
            "organograma_deliberativo": "Comitê Gestor -> Comitê Administrativo -> Câmaras Temáticas",
            "politica_distribuicao_recursos": "Critérios: 40% Coordenadora, 30% Associada 1, 30% Associada 2.",
            "diretrizes_inclusao_assimetrias": "Ações afirmativas para PPGs emergentes e bolsas DCR.",
            "plano_comunicacao_difusao": "Portal da Rede, redes sociais e podcasts trimestrais.",
            "gestao_riscos_mitigacao": "Matriz de riscos com plano de contingência para evasão de bolsistas.",
            "contrapartidas_institucionais": "Infraestrutura de laboratórios, isenção de taxas e salas exclusivas.",
        }
        res_put = self.client.put(
            f"/api/governanca/{self.rede_id}/plano",
            json=payload_update,
            headers=self.headers,
        )
        self.assertEqual(res_put.status_code, 200)
        plano_atualizado = res_put.json()
        self.assertEqual(
            plano_atualizado["organograma_deliberativo"], payload_update["organograma_deliberativo"]
        )
        self.assertEqual(
            plano_atualizado["politica_distribuicao_recursos"],
            payload_update["politica_distribuicao_recursos"],
        )
        self.assertEqual(
            plano_atualizado["contrapartidas_institucionais"],
            payload_update["contrapartidas_institucionais"],
        )

    def test_plano_governanca_post_canonico_e_legado(self):
        # Payload vazio deve ser rejeitado (422)
        res_vazio = self.client.post(
            f"/api/governanca/{self.rede_id}/plano",
            json={},
            headers=self.headers,
        )
        self.assertEqual(res_vazio.status_code, 422)

        # Payload canônico (plano_governanca_rede) deve ser aceito
        payload_canonico = {
            "organograma_deliberativo": "Comitê Gestor e Administrativo",
            "politica_distribuicao_recursos": "Rateio transparente entre as IES",
            "diretrizes_inclusao_assimetrias": "Ações afirmativas e redução de assimetrias",
            "plano_comunicacao_difusao": "Divulgação científica multilíngue",
            "gestao_riscos_mitigacao": "Monitoramento contínuo e contingência",
            "contrapartidas_institucionais": "Salas, laboratórios e bolsas institucionais",
            "ano_vigencia": 2026,
        }
        res_post_canonico = self.client.post(
            f"/api/governanca/{self.rede_id}/plano",
            json=payload_canonico,
            headers=self.headers,
        )
        self.assertEqual(res_post_canonico.status_code, 200, res_post_canonico.text)
        self.assertEqual(res_post_canonico.json()["ano_vigencia"], 2026)

        # Payload legado completo deve continuar aceito
        payload_legado = {
            "responsabilidades_comite_gestor": "Decisões estratégicas",
            "responsabilidades_comite_administrativo": "Execução financeira",
            "estrategias": "Inclusão regional",
            "estrategias_comunicacao_divulgacao": "Portal institucional",
            "controle_monitoramento": "Indicadores trimestrais",
            "gestao_riscos_estrategia": "Contingência operacional",
            "distribuicao_equitativa": "Critérios de paridade",
        }
        res_post_legado = self.client.post(
            f"/api/governanca/{self.rede_id}/plano",
            json=payload_legado,
            headers=self.headers,
        )
        self.assertEqual(res_post_legado.status_code, 200, res_post_legado.text)

    # ── 3. Marcos e Entregas (Checklist dos 5 Anos) ─────────────────────────

    def test_inicializar_e_listar_marcos(self):
        """Testa geração automática dos marcos obrigatórios do Edital CAPES (6 base + 5 PC anuais + PC final)."""
        # Os prazos normativos partem da data do Termo de Outorga da Rede (sem ela: 422)
        rede = self.db.get(Rede, self.rede_id)
        original = rede.data_assinatura_termo_outorga
        rede.data_assinatura_termo_outorga = date(2026, 1, 15)
        self.db.commit()
        try:
            res_init = self.client.post(
                f"/api/governanca/{self.rede_id}/marcos/inicializar", headers=self.headers
            )
        finally:
            rede.data_assinatura_termo_outorga = original
            self.db.commit()
        self.assertEqual(res_init.status_code, 200, res_init.text)
        marcos = res_init.json()
        self.assertEqual(len(marcos), 12)

        tipos_esperados = {
            "ATA_INICIAL_60_DIAS",
            "RELATORIO_ANO_1",
            "AVALIACAO_INTERMEDIARIA_ANO_2",
            "RELATORIO_ANO_3",
            "AVALIACAO_FINAL_ANO_5",
            "INDICADORES_EVOLUCAO",
            "PRESTACAO_CONTAS_ANUAL",
            "PRESTACAO_CONTAS_FINAL",
        }
        tipos_obtidos = {m["tipo_marco"] for m in marcos}
        self.assertEqual(tipos_esperados, tipos_obtidos)

        # Verificar se marcos possuem alertas e dias restantes calculados
        for m in marcos:
            self.assertIn("dias_restantes", m)
            self.assertIn("alerta_prazo", m)
            self.assertIn("atrasado", m)

    def test_validacao_cumprimento_metas_minimo_80_porcento(self):
        """Avaliação Intermediária (Ano 2) e Final (Ano 5) exigem percentual >= 80% sob risco de suspensão."""
        # 1. Cadastrar marco de avaliação intermediária
        data_futura = (date.today() + timedelta(days=700)).isoformat()
        payload = {
            "tipo_marco": "AVALIACAO_INTERMEDIARIA_ANO_2",
            "data_limite_capes": data_futura,
            "status_entrega": "PENDENTE",
        }
        res_create = self.client.post(
            f"/api/governanca/{self.rede_id}/marcos", json=payload, headers=self.headers
        )
        self.assertEqual(res_create.status_code, 201)
        marco_id = res_create.json()["id"]

        # 2. Tentar entregar com percentual abaixo de 80% (ex: 75.0%) -> DEVE FALHAR (422)
        res_fail = self.client.put(
            f"/api/governanca/{self.rede_id}/marcos/{marco_id}",
            json={
                "status_entrega": "ENTREGUE",
                "percentual_cumprimento_metas": 75.0,
            },
            headers=self.headers,
        )
        self.assertEqual(res_fail.status_code, 422)
        self.assertIn("mínimo 80.0%", res_fail.json()["detail"])

        # 3. Tentar entregar sem informar percentual -> DEVE FALHAR (422)
        res_fail_sem_metas = self.client.put(
            f"/api/governanca/{self.rede_id}/marcos/{marco_id}",
            json={
                "status_entrega": "ENTREGUE",
            },
            headers=self.headers,
        )
        self.assertEqual(res_fail_sem_metas.status_code, 422)
        self.assertIn("é obrigatório", res_fail_sem_metas.json()["detail"])

        # 4. Entregar com 85.0% -> DEVE SUCEDER (200)
        res_ok = self.client.put(
            f"/api/governanca/{self.rede_id}/marcos/{marco_id}",
            json={
                "status_entrega": "ENTREGUE",
                "percentual_cumprimento_metas": 85.0,
                "arquivo_comprobatorio_url": "https://capes.gov.br/relatorios/avaliacao_ano_2.pdf",
            },
            headers=self.headers,
        )
        self.assertEqual(res_ok.status_code, 200)
        dados_ok = res_ok.json()
        self.assertEqual(dados_ok["status_entrega"], "ENTREGUE")
        self.assertEqual(dados_ok["percentual_cumprimento_metas"], 85.0)
        self.assertIn("Entregue com sucesso", dados_ok["alerta_prazo"])

    def test_pydantic_validator_marco_metas(self):
        """Validação Pydantic direta do schema MarcoGovernancaCreate."""
        with self.assertRaises(ValidationError):
            MarcoGovernancaCreate(
                tipo_marco=TipoMarcoEnum.AVALIACAO_FINAL_ANO_5,
                data_limite_capes=date.today(),
                status_entrega=StatusEntregaEnum.ENTREGUE,
                percentual_cumprimento_metas=72.0,  # < 80%
            )

    # ── 4. Ações de Comunicação (Subdomínio de Governança) ──────────────────

    def test_crud_acoes_comunicacao(self):
        """Testa o ciclo completo de registro, listagem decrescente e exclusão de ações de comunicação."""
        # 1. Cadastrar 3 ações com datas distintas
        a1 = {
            "data_publicacao": "2026-03-01",
            "tipo_midia": "SITE_INSTITUCIONAL",
            "idioma": "PORTUGUES",
            "titulo_acao": "Lançamento do Portal da Rede Global CAPES",
            "url_comprovacao": "https://rede.ufg.br/noticia-1",
        }
        a2 = {
            "data_publicacao": "2026-05-15",
            "tipo_midia": "IMPRENSA",
            "idioma": "INGLES",
            "titulo_acao": "International Press Release: CAPES Global Network",
            "url_comprovacao": "https://nature.com/news/capes-global-network",
        }
        a3 = {
            "data_publicacao": "2026-02-10",
            "tipo_midia": "REDE_SOCIAL",
            "idioma": "ESPANHOL",
            "titulo_acao": "Campaña en Redes Sociales sobre Becas Sandwich",
            "url_comprovacao": "https://instagram.com/p/capesglobal",
        }

        res1 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao", json=a1, headers=self.headers
        )
        self.assertEqual(res1.status_code, 201)
        res2 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao", json=a2, headers=self.headers
        )
        self.assertEqual(res2.status_code, 201)
        res3 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao", json=a3, headers=self.headers
        )
        self.assertEqual(res3.status_code, 201)

        acao2_id = res2.json()["id"]

        # 2. Listar e verificar ordenação decrescente por data_publicacao
        res_list = self.client.get(
            f"/api/governanca/{self.rede_id}/comunicacao", headers=self.headers
        )
        self.assertEqual(res_list.status_code, 200)
        acoes = res_list.json()
        self.assertEqual(len(acoes), 3)

        # Datas esperadas em ordem decrescente: 2026-05-15, 2026-03-01, 2026-02-10
        self.assertEqual(acoes[0]["data_publicacao"], "2026-05-15")
        self.assertEqual(acoes[0]["tipo_midia"], "IMPRENSA")
        self.assertEqual(acoes[0]["idioma"], "INGLES")

        self.assertEqual(acoes[1]["data_publicacao"], "2026-03-01")
        self.assertEqual(acoes[1]["tipo_midia"], "SITE_INSTITUCIONAL")

        self.assertEqual(acoes[2]["data_publicacao"], "2026-02-10")
        self.assertEqual(acoes[2]["tipo_midia"], "REDE_SOCIAL")

        # 3. Remover ação
        res_del = self.client.delete(
            f"/api/governanca/{self.rede_id}/comunicacao/{acao2_id}", headers=self.headers
        )
        self.assertEqual(res_del.status_code, 204)

        # 4. Verificar se a contagem caiu para 2
        res_list2 = self.client.get(
            f"/api/governanca/{self.rede_id}/comunicacao", headers=self.headers
        )
        self.assertEqual(len(res_list2.json()), 2)

        # 5. Tentar remover novamente -> 404
        res_del_404 = self.client.delete(
            f"/api/governanca/{self.rede_id}/comunicacao/{acao2_id}", headers=self.headers
        )
        self.assertEqual(res_del_404.status_code, 404)

    def test_validacao_acoes_comunicacao(self):
        """Validação de enums e campos obrigatórios para ações de comunicação."""
        # tipo_midia inválido
        payload_midia_invalida = {
            "data_publicacao": "2026-04-01",
            "tipo_midia": "TELEVISAO_LOCAL",  # Não existe no Enum
            "idioma": "PORTUGUES",
            "titulo_acao": "Entrevista",
        }
        res1 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao",
            json=payload_midia_invalida,
            headers=self.headers,
        )
        self.assertEqual(res1.status_code, 422)

        # idioma inválido
        payload_idioma_invalido = {
            "data_publicacao": "2026-04-01",
            "tipo_midia": "EVENTO",
            "idioma": "MANDARIM",  # Não existe no Enum
            "titulo_acao": "Workshop Internacional",
        }
        res2 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao",
            json=payload_idioma_invalido,
            headers=self.headers,
        )
        self.assertEqual(res2.status_code, 422)

        # título muito curto (< 2 chars)
        payload_titulo_curto = {
            "data_publicacao": "2026-04-01",
            "tipo_midia": "OUTRO",
            "idioma": "OUTRO",
            "titulo_acao": "X",
        }
        res3 = self.client.post(
            f"/api/governanca/{self.rede_id}/comunicacao",
            json=payload_titulo_curto,
            headers=self.headers,
        )
        self.assertEqual(res3.status_code, 422)

    def test_compartilhamento_infraestrutura_e_paridade_comite_gestor(self):
        """Valida CRUD de compartilhamento de infraestrutura e paridade do Comitê Gestor (Onda 2)."""
        from app.models import CompartilhamentoInfraestrutura

        self.db.query(CompartilhamentoInfraestrutura).filter(
            CompartilhamentoInfraestrutura.rede_id == self.rede_id
        ).delete()
        self.db.commit()

        # Rejeita IES cedente == IES beneficiária
        res_igual = self.client.post(
            f"/api/governanca/{self.rede_id}/compartilhamentos",
            json={
                "ies_cedente_id": "UFG",
                "ies_beneficiaria_id": "UFG",
                "tipo_infraestrutura": "laboratorio_pesquisa",
            },
            headers=self.headers,
        )
        self.assertEqual(res_igual.status_code, 422)

        # Cria compartilhamento válido
        res_ok = self.client.post(
            f"/api/governanca/{self.rede_id}/compartilhamentos",
            json={
                "ies_cedente_id": "UFG",
                "ies_beneficiaria_id": "IF Goiano",
                "tipo_infraestrutura": "centro_idiomas",
                "qtd_beneficiarios": 24,
                "ano": 2026,
            },
            headers=self.headers,
        )
        self.assertEqual(res_ok.status_code, 201, res_ok.text)
        comp_id = res_ok.json()["id"]

        res_stats = self.client.get(
            f"/api/governanca/{self.rede_id}/compartilhamentos/estatisticas",
            headers=self.headers,
        )
        self.assertEqual(res_stats.status_code, 200)
        self.assertEqual(res_stats.json()["total_compartilhamentos"], 1)
        self.assertEqual(res_stats.json()["total_beneficiarios"], 24)

        res_del = self.client.delete(
            f"/api/governanca/{self.rede_id}/compartilhamentos/{comp_id}",
            headers=self.headers,
        )
        self.assertEqual(res_del.status_code, 204)

        # Paridade do Comitê Gestor
        res_par = self.client.get(
            f"/api/governanca/{self.rede_id}/comites/paridade",
            headers=self.headers,
        )
        self.assertEqual(res_par.status_code, 200)
        self.assertIn("meta_membros_comite_gestor", res_par.json())
        self.assertEqual(res_par.json()["meta_membros_comite_gestor"], 12)


if __name__ == "__main__":
    unittest.main()
