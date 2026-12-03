# -*- coding: utf-8 -*-
"""
test_mobilidade.py — Testes unitários e de integração para a Dimensão 5: Mobilidade (IN/OUT).
Valida Diagnóstico de Mobilidade Agregado (2017-2024), travas de duração por modalidade de bolsa
e regras estritas de missões de trabalho internacionais (7 a 20 dias e nível de alocação exclusivo).
"""

import unittest
from datetime import date

from pydantic import ValidationError

from app.core.database import SessionLocal
from app.models import BolsaMobilidade, DiagnosticoMobilidade, EditalInterno, MissaoTrabalho
from app.models.acesso import Pedido  # noqa: E402
from app.models.arquivo import Arquivo
from app.schemas.mobilidade import (
    BolsaMobilidadeCreate,
    BolsaMobilidadeUpdate,
    DiagnosticoMobilidadeCreate,
    EditalInternoCreate,
    EditalInternoUpdate,
    MissaoTrabalhoCreate,
)
from app.schemas.pedidos import (
    SolicitacaoBolsaPayload,
    validar_payload_pedido_bolsa,
)
from app.services import mobilidade_service
from app.services.colecoes_relacionais_service import _aplicar_payload, _parse_uuid  # noqa: E402


def _uuid_teste(chave: str):
    return _parse_uuid(chave)


class TestMobilidadeInOut(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from app.services.hooks.hooks_init import registrar_hooks

        registrar_hooks()
        cls.db = SessionLocal()
        cls.rede_id = "demo"

    # 4.1 C.2 (tarefa 79): missão do Comitê Gestor só para membros ativos do CG/CA.
    COMITE_TESTE_ID = "7e57c0de-0000-4000-8000-00000000c0a0"
    MEMBROS_CG_TESTE = (
        ("7e57c0de-0000-4000-8000-00000000c0a1", "Prof. Diretor Gestor"),
        ("7e57c0de-0000-4000-8000-00000000c0a2", "Prof. Visitante"),
    )

    @classmethod
    def tearDownClass(cls):
        from sqlalchemy import text as sql_text

        cls.db.rollback()
        cls.db.execute(
            sql_text(
                "UPDATE missoes_trabalho SET membro_comite_id = NULL WHERE membro_comite_id IN (SELECT id FROM membros_comite WHERE comite_id = :c)"
            ),
            {"c": cls.COMITE_TESTE_ID},
        )
        cls.db.execute(
            sql_text("DELETE FROM membros_comite WHERE comite_id = :c"), {"c": cls.COMITE_TESTE_ID}
        )
        cls.db.execute(sql_text("DELETE FROM comites WHERE id = :c"), {"c": cls.COMITE_TESTE_ID})
        cls.db.commit()
        cls.db.close()

    def setUp(self):
        # Limpa dados de teste
        self.db.query(DiagnosticoMobilidade).filter(
            DiagnosticoMobilidade.rede_id == self.rede_id
        ).delete()
        self.db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == self.rede_id).delete()
        self.db.query(EditalInterno).filter(EditalInterno.rede_id == self.rede_id).delete()
        self.db.query(MissaoTrabalho).filter(MissaoTrabalho.rede_id == self.rede_id).delete()
        self.db.query(Pedido).filter(
            Pedido.rede_id == self.rede_id,
            Pedido.id.in_([_uuid_teste("TEST-P01"), _uuid_teste("TEST-P02")]),
        ).delete(synchronize_session=False)
        from sqlalchemy import text as sql_text

        self.db.execute(
            sql_text(
                "INSERT INTO diagnostico_ies (ies, rede_id) "
                "VALUES ('UFG', :r) ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.execute(
            sql_text(
                "INSERT INTO tema (id, nome, rede_id, coordenador_aposentado) "
                "VALUES (gen_random_uuid(), 'Tema-Transição-Energética', :r, false) "
                "ON CONFLICT (rede_id, nome) DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        tema_uuid = self.db.execute(
            sql_text(
                "SELECT id FROM tema WHERE rede_id = :r AND nome = 'Tema-Transição-Energética'"
            ),
            {"r": self.rede_id},
        ).scalar()
        self.db.execute(
            sql_text(
                "INSERT INTO projeto (id, rede_id, tema_id, titulo) "
                "VALUES ('PROJ-01', :r, :tid, 'Projeto Teste') "
                "ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id, "tid": tema_uuid},
        )
        self.db.execute(
            sql_text(
                "INSERT INTO comites (id, rede_id, tipo_comite) "
                "VALUES (:c, :r, 'ADMINISTRATIVO') ON CONFLICT DO NOTHING"
            ),
            {"c": self.COMITE_TESTE_ID, "r": self.rede_id},
        )
        for membro_id, nome in self.MEMBROS_CG_TESTE:
            self.db.execute(
                sql_text(
                    "INSERT INTO membros_comite "
                    "(id, comite_id, rede_id, instituicao_id, nome_representante, papel_comite, status) "
                    "VALUES (:i, :c, :r, 'UFG', :n, 'MEMBRO_EXTERNO', 'ativo') ON CONFLICT DO NOTHING"
                ),
                {"i": membro_id, "c": self.COMITE_TESTE_ID, "r": self.rede_id, "n": nome},
            )
        self.db.execute(
            sql_text(
                "INSERT INTO ppg_rede (rede_id, codigo_ppg, ies, nome_ppg) "
                "VALUES (:r, 'PPG-TESTE-01', 'UFG', 'Programa Teste') "
                "ON CONFLICT DO NOTHING"
            ),
            {"r": self.rede_id},
        )
        self.db.commit()

    def tearDown(self):
        self.db.rollback()

    # ── 1. Diagnóstico de Mobilidade Agregado ──────────────────────────────────

    def test_diagnostico_mobilidade_agregado_sucesso(self):
        """Valida que o diagnóstico armazena contagens agregadas sem exigir dados nominais."""
        d1 = mobilidade_service.criar_diagnostico(
            self.db,
            self.rede_id,
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=12,
                ano_referencia=2022,
            ),
        )
        self.assertEqual(d1.continente, "EUROPA")
        self.assertEqual(d1.tipo_fluxo, "OUT")
        self.assertEqual(d1.qtd_bolsas, 12)

        d2 = mobilidade_service.criar_diagnostico(
            self.db,
            self.rede_id,
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="América do Norte",  # Normalização automática
                tipo_fluxo="Entrada",  # Normalização automática
                modalidade="Professor Visitante",
                qtd_bolsas=4,
                ano_referencia=2023,
            ),
        )
        self.assertEqual(d2.continente, "AMERICA_NORTE")
        self.assertEqual(d2.tipo_fluxo, "IN")

        resumo = mobilidade_service.obter_resumo_diagnostico(self.db, self.rede_id)
        self.assertEqual(resumo.total_bolsas, 16)
        self.assertEqual(resumo.total_out, 12)
        self.assertEqual(resumo.total_in, 4)
        self.assertEqual(resumo.por_continente["EUROPA"], 12)
        self.assertEqual(resumo.por_continente["AMERICA_NORTE"], 4)

    def test_diagnostico_mobilidade_validacao_continente_e_fluxo(self):
        """Bloqueia continentes e fluxos inválidos."""
        with self.assertRaises(ValidationError):
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="CONTINENTE_INEXISTENTE",
                tipo_fluxo="OUT",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=5,
            )

        with self.assertRaises(ValidationError):
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="TRANSITO_INVALIDO",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=5,
            )

    # ── 2. Execução de Mobilidade (Bolsas Futuras) - Limites de Duração ────────

    def test_bolsa_doutorado_sanduiche_duracao(self):
        """Valida que Doutorado Sanduíche exige entre 4 e 9 meses e exige dados nominais."""
        # Válido: 6 meses
        b = BolsaMobilidadeCreate(
            categoria_beneficiario="pos_graduando",
            nivel_curso="doutorado",
            instituicao_id="UFG",
            beneficiario_nome="Ana Clara Souza",
            modalidade="DOUTORADO_SANDUÍCHE",
            duracao_meses=6.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b.modalidade, "DOUTORADO_SANDUICHE")
        self.assertEqual(b.beneficiario_nome, "Ana Clara Souza")

        # Inválido: sem dados nominais do beneficiário
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                modalidade="Doutorado Sanduíche",
                duracao_meses=6.0,
                tipo_fluxo="OUT",
            )

        # Inválido: 3 meses (< 4)
        with self.assertRaises(ValidationError) as ctx:
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                beneficiario_nome="Ana Clara Souza",
                modalidade="Doutorado Sanduíche",
                duracao_meses=3.0,
                tipo_fluxo="OUT",
            )
        self.assertIn("entre 4 e 9 meses", str(ctx.exception))

        # Inválido: 10 meses (> 9)
        with self.assertRaises(ValidationError) as ctx:
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                beneficiario_nome="Ana Clara Souza",
                modalidade="Doutorado Sanduíche",
                duracao_meses=10.0,
                tipo_fluxo="OUT",
            )
        self.assertIn("entre 4 e 9 meses", str(ctx.exception))

    def test_bolsa_professor_visitante_out_duracao(self):
        """Valida que Professor Visitante OUT (Sênior/Júnior) exige entre 2 e 10 meses."""
        # Válido: 5 meses
        b = BolsaMobilidadeCreate(
            categoria_beneficiario="docente",
            instituicao_id="UFG",
            beneficiario_nome="Prof. João Silva",
            modalidade="Professor Visitante no Exterior (Sênior)",
            duracao_meses=5.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b.modalidade, "PROFESSOR_VISITANTE_OUT")

        # Inválido: 1 mês (< 2)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Prof. João Silva",
                modalidade="PROFESSOR_VISITANTE_OUT",
                duracao_meses=1.0,
                tipo_fluxo="OUT",
            )

        # Inválido: 11 meses (> 10)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Prof. João Silva",
                modalidade="PROFESSOR_VISITANTE_OUT",
                duracao_meses=11.0,
                tipo_fluxo="OUT",
            )

    def test_bolsa_capacitacao_curta_duracao(self):
        """Valida que Capacitação Curta exige de 15 dias a 3 meses."""
        # Válido: 2 meses
        b1 = BolsaMobilidadeCreate(
            categoria_beneficiario="docente",
            instituicao_id="UFG",
            beneficiario_nome="Mariana Técnica",
            modalidade="Capacitação",
            duracao_meses=2.0,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b1.modalidade, "CAPACITACAO_CURTA")

        # Válido: 45 dias
        b2 = BolsaMobilidadeCreate(
            categoria_beneficiario="docente",
            instituicao_id="UFG",
            beneficiario_nome="Mariana Técnica",
            modalidade="CAPACITACAO_CURTA",
            duracao_dias=45,
            tipo_fluxo="OUT",
        )
        self.assertEqual(b2.duracao_dias, 45)

        # Inválido: 4 meses (> 3 meses)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Mariana Técnica",
                modalidade="CAPACITACAO_CURTA",
                duracao_meses=4.0,
                tipo_fluxo="OUT",
            )

        # Inválido: 10 dias (< 15 dias)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Mariana Técnica",
                modalidade="CAPACITACAO_CURTA",
                duracao_dias=10,
                tipo_fluxo="OUT",
            )

    def test_bolsa_professor_visitante_in_duracao(self):
        """Valida que Professor Visitante IN aceita até 12 meses."""
        # Válido: 10 meses
        b = BolsaMobilidadeCreate(
            categoria_beneficiario="docente",
            instituicao_id="UFG",
            beneficiario_nome="Dr. Alexander Brown",
            modalidade="Professor Visitante no Brasil",
            duracao_meses=10.0,
            tipo_fluxo="IN",
        )
        self.assertEqual(b.modalidade, "PROFESSOR_VISITANTE_IN")

        # Inválido: 13 meses (> 12)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Dr. Alexander Brown",
                modalidade="PROFESSOR_VISITANTE_IN",
                duracao_meses=13.0,
                tipo_fluxo="IN",
            )

    def test_bolsa_jovem_talento_e_posdoc_duracao(self):
        """Valida que Jovem Talento e Pós-Doc IN exigem no mínimo 6 meses."""
        # Válido: 8 meses
        b = BolsaMobilidadeCreate(
            categoria_beneficiario="docente",
            instituicao_id="UFG",
            beneficiario_nome="Dra. Beatriz Santos",
            modalidade="Jovem Talento",
            duracao_meses=8.0,
            tipo_fluxo="IN",
        )
        self.assertEqual(b.modalidade, "JOVEM_TALENTO")

        # Inválido: 5 meses (< 6)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Dra. Beatriz Santos",
                modalidade="Pós-Doc IN",
                duracao_meses=5.0,
                tipo_fluxo="IN",
            )

        # Inválido: 5 meses (< 6)
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                modalidade="Pós-Doc IN",
                duracao_meses=5.0,
                tipo_fluxo="IN",
            )

    # ── 3. Missões de Trabalho Internacionais ─────────────────────────────────

    def test_missao_trabalho_duracao_e_nivel_sucesso(self):
        """Valida missão com duração de 7 a 20 dias, dados nominais e nível exclusivo de alocação."""
        # Válida no nível tema
        m1 = mobilidade_service.criar_missao(
            self.db,
            self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão de Prospecção Internacional de Parcerias",
                membro_nome="Prof. Carlos Eduardo",
                pais_destino="Alemanha",
                duracao_dias=12,
                auxilio_deslocamento=True,
                seguro_viagem=True,
                tema_id="Tema-Transição-Energética",
            ),
        )
        self.assertEqual(m1.duracao_dias, 12)
        self.assertEqual(m1.membro_nome, "Prof. Carlos Eduardo")
        self.assertTrue(m1.auxilio_deslocamento)
        self.assertTrue(m1.seguro_viagem)
        self.assertEqual(m1.nivel_alocacao, "tema")
        self.assertEqual(m1.origem_registro, "MANUAL_EXTERNO")

        # Válida no nível projeto
        m2 = mobilidade_service.criar_missao(
            self.db,
            self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Técnica de Experimentos Laboratoriais",
                membro_nome="Dra. Aline Souza",
                pais_destino="França",
                duracao_dias=7,  # limite inferior
                auxilio_deslocamento=False,
                seguro_viagem=True,
                projeto_id="PROJ-01",
            ),
        )
        self.assertEqual(m2.duracao_dias, 7)
        self.assertEqual(m2.nivel_alocacao, "projeto")

        # Válida no nível institucional (Comitê Gestor)
        m3 = mobilidade_service.criar_missao(
            self.db,
            self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Institucional do Comitê Gestor",
                membro_nome="Prof. Diretor Gestor",
                pais_destino="Reino Unido",
                duracao_dias=20,  # limite superior
                auxilio_deslocamento=True,
                seguro_viagem=True,
                instituicao_id="UFG",
            ),
        )
        self.assertEqual(m3.duracao_dias, 20)
        self.assertEqual(m3.nivel_alocacao, "instituicao")

    def test_missao_trabalho_duracao_invalida(self):
        """Bloqueia missões internacionais com duração inferior a 7 ou superior a 20 dias."""
        # Inválido: sem dados nominais do membro
        with self.assertRaises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Sem Membro",
                pais_destino="Portugal",
                duracao_dias=10,
                tema_id="TEMA-01",
            )

        # Inválido: 5 dias (< 7)
        with self.assertRaises(ValidationError) as ctx:
            MissaoTrabalhoCreate(
                titulo="Missão Curta Demais",
                membro_nome="Prof. Participante",
                pais_destino="Portugal",
                duracao_dias=5,
                tema_id="TEMA-01",
            )
        self.assertIn("entre 7 e 20 dias", str(ctx.exception))

        # Inválido: 22 dias (> 20)
        with self.assertRaises(ValidationError) as ctx:
            MissaoTrabalhoCreate(
                titulo="Missão Longa Demais",
                membro_nome="Prof. Participante",
                pais_destino="Portugal",
                duracao_dias=22,
                tema_id="TEMA-01",
            )
        self.assertIn("entre 7 e 20 dias", str(ctx.exception))

    def test_missao_trabalho_nivel_exclusivo_invalido(self):
        """Bloqueia missões sem nível de alocação ou com mais de um nível preenchido."""
        # Inválido: Nenhum nível
        with self.assertRaises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Sem Nível",
                membro_nome="Prof. Participante",
                pais_destino="Espanha",
                duracao_dias=10,
            )

        # Inválido: Dois níveis simultâneos
        with self.assertRaises(ValidationError):
            MissaoTrabalhoCreate(
                titulo="Missão Com Dois Níveis",
                membro_nome="Prof. Participante",
                pais_destino="Espanha",
                duracao_dias=10,
                tema_id="TEMA-01",
                projeto_id="PROJ-01",
            )

    # ── 4. Execução de Mobilidade (Modelo Híbrido: Pedidos + Lançamento Manual) ──

    def test_criacao_manual_externo_sucesso(self):
        """Valida o cadastro manual excepcional de bolsa com dados nominais e origem MANUAL_EXTERNO."""
        b = mobilidade_service.criar_bolsa(
            self.db,
            self.rede_id,
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                beneficiario_nome="Dra. Juliana Silva",
                modalidade="DOUTORADO_SANDUÍCHE",
                duracao_meses=6.0,
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                pais_destino="Alemanha",
            ),
        )
        self.assertEqual(b.beneficiario_nome, "Dra. Juliana Silva")
        self.assertEqual(b.origem_registro, "MANUAL_EXTERNO")
        self.assertEqual(b.modalidade, "DOUTORADO_SANDUICHE")

    def test_painel_execucao_modelo_hibrido(self):
        """Valida que o painel de acompanhamento agrega os fluxos automático (pedidos) e manual (externo)."""
        # 1. Simula pedidos gravados pelo Módulo de Pedidos (fluxo automático)
        p1 = {
            "id": "TEST-P01",
            "rubrica": "bolsas",
            "item": "Doutorado Sanduíche no exterior",
            "meses": 6,
            "status": "aprovado",
            "valor": 45000.0,
            "beneficiario": "Ana Discente",
            "ies": "UFG",
            "data_inicio": "2026-03-01",
            "destino_pais": "França",
        }
        p2 = {
            "id": "TEST-P02",
            "rubrica": "bolsas",
            "item": "Professor Visitante no Brasil",
            "meses": 10,
            "status": "em_execucao",
            "valor": 80000.0,
            "beneficiario": "Dr. Hans Muller",
            "ies": "UFG",
            "data_inicio": "2026-04-01",
            "pais": "Alemanha",
        }
        for ped in (p1, p2):
            obj = Pedido(id=_uuid_teste(ped["id"]), rede_id=self.rede_id)
            _aplicar_payload(obj, Pedido, ped)
            self.db.add(obj)
        self.db.commit()

        # 2. Cadastra bolsa e missão manuais (fluxo manual externo)
        mobilidade_service.criar_bolsa(
            self.db,
            self.rede_id,
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Pesquisador Externo 1",
                modalidade="PROFESSOR_VISITANTE_OUT",
                duracao_meses=4.0,
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
            ),
        )
        mobilidade_service.criar_missao(
            self.db,
            self.rede_id,
            MissaoTrabalhoCreate(
                titulo="Missão Externa Híbrida",
                membro_nome="Prof. Visitante",
                pais_destino="Canadá",
                duracao_dias=14,
                instituicao_id="UFG",
                origem_registro="MANUAL_EXTERNO",
            ),
        )

        # 3. Executa a leitura consolidada pelo serviço de mobilidade
        painel = mobilidade_service.obter_painel_execucao(self.db, self.rede_id)
        self.assertGreaterEqual(painel.total_pedidos_mobilidade, 4)
        self.assertGreaterEqual(painel.total_bolsas, 3)
        self.assertGreaterEqual(painel.total_missoes, 1)

        # Valida que por_origem reflete o modelo híbrido
        self.assertIn("SISTEMA_PEDIDOS", painel.por_origem)
        self.assertIn("MANUAL_EXTERNO", painel.por_origem)
        self.assertGreaterEqual(painel.por_origem["SISTEMA_PEDIDOS"], 2)
        self.assertGreaterEqual(painel.por_origem["MANUAL_EXTERNO"], 2)

        # 4. Consulta de bolsas filtradas por origem
        bolsas_automaticas = mobilidade_service.listar_bolsas(
            self.db, self.rede_id, origem_registro="SISTEMA_PEDIDOS"
        )
        for b in bolsas_automaticas:
            self.assertEqual(b.origem_registro, "SISTEMA_PEDIDOS")

        bolsas_manuais = mobilidade_service.listar_bolsas(
            self.db, self.rede_id, origem_registro="MANUAL_EXTERNO"
        )
        for b in bolsas_manuais:
            self.assertEqual(b.origem_registro, "MANUAL_EXTERNO")

    def test_modulo_pedidos_bloqueia_duracao_invalida_capes(self):
        """Valida que o schema do Módulo de Pedidos aplica estritamente as travas de vigência da CAPES."""
        # 1. Doutorado Sanduíche: 4 a 9 meses
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Doutorado Sanduíche no exterior",
                    "meses": 2,  # inválido: < 4
                }
            )
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Doutorado Sanduíche no exterior",
                    "meses": 11,  # inválido: > 9
                }
            )

        # 2. Professor Visitante OUT: 2 a 10 meses
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Professor Visitante no Exterior (Sênior)",
                    "meses": 1,  # inválido: < 2
                }
            )
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Professor Visitante Júnior no exterior",
                    "meses": 12,  # inválido: > 10
                }
            )

        # 3. Capacitação Curta: 15 dias a 3 meses (0.5 a 3 meses)
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Capacitação de curta duração",
                    "meses": 0.2,  # inválido: < 0.5
                }
            )
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Capacitação Curta",
                    "meses": 5.0,  # inválido: > 3.0
                }
            )

        # 4. Professor Visitante no Brasil (IN): até 12 meses
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Professor Visitante no Brasil",
                    "meses": 14.0,  # inválido: > 12.0
                }
            )

        # 5. Jovem Talento / Pós-Doc (IN): mínimo de 6 meses
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Jovem Talento",
                    "meses": 4.0,  # inválido: < 6.0
                }
            )
        with self.assertRaises(ValueError):
            validar_payload_pedido_bolsa(
                {
                    "rubrica": "bolsas",
                    "item": "Pós-Doutorado com experiência no exterior",
                    "meses": 3.0,  # inválido: < 6.0
                }
            )

        # Casos válidos não devem levantar exceção
        p_valido1 = validar_payload_pedido_bolsa(
            {
                "rubrica": "bolsas",
                "item": "Doutorado Sanduíche",
                "meses": 6.0,
            }
        )
        self.assertEqual(p_valido1["meses"], 6.0)

        p_valido2 = validar_payload_pedido_bolsa(
            {
                "rubrica": "bolsas",
                "item": "Professor Visitante no Brasil",
                "meses": 12.0,
            }
        )
        self.assertEqual(p_valido2["meses"], 12.0)

        # Teste via SolicitacaoBolsaPayload
        s = SolicitacaoBolsaPayload(
            instituicao_id="UFG",
            modalidade="Doutorado Sanduíche",
            duracao_meses=8.0,
        )
        self.assertEqual(s.duracao_meses, 8.0)

    def test_bolsa_e_diagnostico_campos_anexo3_onda2(self):
        """Valida categoria_beneficiario, pais_origem e com_acordo em bolsas e diagnóstico (Onda 2)."""
        diag = mobilidade_service.criar_diagnostico(
            self.db,
            self.rede_id,
            DiagnosticoMobilidadeCreate(
                instituicao_id="UFG",
                continente="EUROPA",
                tipo_fluxo="OUT",
                modalidade="Doutorado Sanduíche",
                qtd_bolsas=12,
                ano_referencia=2023,
                categoria_beneficiario="pos_graduando",
                agencia_fomento="capes",
                com_acordo=True,
            ),
        )
        self.assertEqual(diag.categoria_beneficiario, "pos_graduando")
        self.assertEqual(diag.agencia_fomento, "capes")
        self.assertTrue(diag.com_acordo)

        bolsa = mobilidade_service.criar_bolsa(
            self.db,
            self.rede_id,
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Dr. Hans Mueller",
                modalidade="Professor Visitante no Brasil",
                duracao_meses=6.0,
                tipo_fluxo="IN",
                pais_origem="Alemanha",
                categoria_beneficiario="docente",
                com_acordo=True,
                fonte_recurso="capes",
            ),
        )
        self.assertEqual(bolsa.pais_origem, "Alemanha")
        self.assertEqual(bolsa.continente, "EUROPA")
        self.assertEqual(bolsa.categoria_beneficiario, "docente")
        self.assertTrue(bolsa.com_acordo)

    def test_editais_internos_edital_13_2025(self):
        """Valida criação/edição completa de edital interno com limpeza, derivação de ano e datas."""
        ed = mobilidade_service.criar_edital_interno(
            self.db,
            self.rede_id,
            EditalInternoCreate(
                numero="Edital 01/2026-GAIA/UFG",
                titulo="Chamada Interna Doutorado Sanduíche",
                ies_emissora="UFG",
                tipo_fluxo="out",
                publico_alvo=["Doutorado Sanduíche", "Professor Visitante Júnior"],
                vagas=4,
                data_publicacao=date(2026, 3, 1),
                data_resultado=date(2026, 4, 15),
                criterios_merito="Qualidade do projeto e aderência aos temas",
                criterios_inelegibilidade="Pendências em prestações de contas",
                prazo_recurso_dias=5,
                data_limite_recurso=date(2026, 4, 20),
                meios_divulgacao="Portal da IES, Redes sociais",
                declaracao_lei_15124=True,
                tema_id="",
            ),
        )
        self.assertEqual(ed.tipo_fluxo, "OUT")
        self.assertEqual(ed.publico_alvo, "Doutorado Sanduíche, Professor Visitante Júnior")
        self.assertEqual(ed.ano, 2026)
        self.assertIsNone(ed.tema_id)
        self.assertEqual(ed.meios_divulgacao, ["Portal da IES", "Redes sociais"])
        self.assertTrue(ed.declaracao_lei_15124)

        # Sem declaracao_lei_15124 no payload não deve falhar NOT NULL no banco
        ed_min = mobilidade_service.criar_edital_interno(
            self.db,
            self.rede_id,
            EditalInternoCreate(titulo="Chamada mínima", declaracao_lei_15124=None),
        )
        self.assertFalse(ed_min.declaracao_lei_15124)

        # Atualização recalcula ano ao mudar data_publicacao
        ed_upd = mobilidade_service.atualizar_edital_interno(
            self.db,
            self.rede_id,
            ed.id,
            EditalInternoUpdate(
                data_publicacao=date(2027, 2, 10),
                data_resultado=date(2027, 3, 15),
                data_limite_recurso=date(2027, 3, 20),
            ),
        )
        self.assertEqual(ed_upd.ano, 2027)

        # Resultado anterior à publicação deve falhar
        with self.assertRaises(ValidationError):
            EditalInternoCreate(
                titulo="Edital inválido",
                data_publicacao=date(2026, 5, 10),
                data_resultado=date(2026, 5, 1),
                declaracao_lei_15124=True,
            )

    def test_afastamentos_bolsas_modalidades_oficiais_e_validacoes(self):
        """Valida modalidades oficiais IN/OUT, ppg_id/fonte_recurso/status/formato, datas e update parcial."""
        # 1. Modalidade oficial OUT com ppg_id, fonte_recurso, status, formato e derivação de ano
        b_out = mobilidade_service.criar_bolsa(
            self.db,
            self.rede_id,
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Lucas Martins",
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                ppg_id="PPG-TESTE-01",
                tipo_fluxo="OUT",
                formato="Híbrido",
                modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                pais_destino="Portugal",
                com_acordo=True,
                duracao_meses=6.0,
                data_inicio=date(2026, 8, 1),
                data_fim=date(2027, 1, 31),
                status="concedida",
                # 4.1 A.1 / A.4: concessão exige as duas declarações (tarefas 86 e 87).
                declaracao_ausencia_parentesco=True,
                declaracao_nao_acumulacao=True,
                fonte_recurso="fap",
                tema_id="",
                arquivo_id="",
            ),
        )
        self.assertEqual(b_out.modalidade, "DOUTORADO_SANDUICHE_EXTERIOR")
        self.assertEqual(b_out.formato, "hibrido")
        self.assertEqual(b_out.ppg_id, "PPG-TESTE-01")
        self.assertEqual(b_out.fonte_recurso, "fap")
        self.assertEqual(b_out.status, "concedida")
        self.assertEqual(b_out.continente, "EUROPA")
        self.assertEqual(b_out.ano, 2026)
        self.assertIsNone(b_out.tema_id)
        self.assertIsNone(b_out.arquivo_id)

        # 2. Modalidade IN "Doutorado Sanduíche no Brasil" deve mapear para DOUTORADO_SANDUICHE_BRASIL (IN)
        b_in = mobilidade_service.criar_bolsa(
            self.db,
            self.rede_id,
            BolsaMobilidadeCreate(
                instituicao_id="UFG",
                beneficiario_nome="Dra. Mei Lin",
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                tipo_fluxo="IN",
                formato="presencial",
                modalidade="Doutorado Sanduíche no Brasil",
                pais_origem="China",
                duracao_meses=8.0,
                data_inicio=date(2027, 3, 1),
                status="planejada",
                fonte_recurso="capes",
            ),
        )
        self.assertEqual(b_in.modalidade, "DOUTORADO_SANDUICHE_BRASIL")
        self.assertEqual(b_in.continente, "ASIA")
        self.assertTrue(b_in.is_brics)
        self.assertEqual(b_in.ano, 2027)

        # 3. Atualização parcial não deve sobrescrever tipo_fluxo ou instituicao_id omitidos
        b_upd = mobilidade_service.atualizar_bolsa(
            self.db,
            self.rede_id,
            b_in.id,
            BolsaMobilidadeUpdate(duracao_meses=9.0, status="finalizada"),
        )
        self.assertEqual(b_upd.instituicao_id, "UFG")
        self.assertEqual(b_upd.tipo_fluxo, "IN")
        self.assertEqual(float(b_upd.duracao_meses), 9.0)
        self.assertEqual(b_upd.status, "finalizada")

        # 4. Data fim anterior à data de início deve falhar
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="docente",
                instituicao_id="UFG",
                beneficiario_nome="Carlos Silva",
                modalidade="CAPACITACAO_CURTA_DURACAO",
                duracao_dias=30,
                tipo_fluxo="OUT",
                data_inicio=date(2026, 6, 10),
                data_fim=date(2026, 6, 1),
            )

        # 5. Duração fora da faixa para modalidade oficial deve falhar
        with self.assertRaises(ValidationError):
            BolsaMobilidadeCreate(
                categoria_beneficiario="pos_graduando",
                nivel_curso="doutorado",
                instituicao_id="UFG",
                beneficiario_nome="Carlos Silva",
                modalidade="DOUTORADO_SANDUICHE_BRASIL",
                duracao_meses=4.0,
                tipo_fluxo="IN",
            )

    def test_indicacao_bolsa_cria_beneficiario_envia_email_e_completa_meus_dados(self):
        """Indicação mínima vincula beneficiário, dá acesso como 'beneficiario', envia link e permite completar em Meus dados."""
        import uuid
        from unittest.mock import patch

        from fastapi.testclient import TestClient
        from sqlalchemy import text as sql_text

        from app.core.security import criar_jwt
        from app.main import app
        from app.models.onda0_entidades import BeneficiarioRede

        email_bolsista = f"bolsista.{uuid.uuid4().hex[:8]}@ufg.br"
        client = TestClient(app)

        try:
            with patch("app.services.email_service.send_email", return_value=True) as mock_email:
                bolsa = mobilidade_service.criar_bolsa(
                    self.db,
                    self.rede_id,
                    BolsaMobilidadeCreate(
                        instituicao_id="UFG",
                        beneficiario_nome="Maria Bolsista Teste",
                        beneficiario_documento="52998224725",
                        beneficiario_email=email_bolsista,
                        categoria_beneficiario="pos_graduando",
                        nivel_curso="doutorado",
                        tipo_fluxo="OUT",
                        modalidade="DOUTORADO_SANDUICHE_EXTERIOR",
                        pais_destino="Alemanha",
                        duracao_meses=6.0,
                        status="planejada",
                        janela="1_janela",
                        situacao_selecao="aprovado",
                    ),
                )
            self.assertIsNotNone(bolsa.beneficiario_id)
            self.assertEqual(bolsa.janela, "1_janela")
            self.assertEqual(bolsa.situacao_selecao, "aprovado")
            mock_email.assert_called_once()
            destino, assunto, html = mock_email.call_args[0]
            self.assertEqual(destino, email_bolsista)
            self.assertIn("bolsa", assunto.lower())
            self.assertIn(f"/{self.rede_id}/meus-dados", html)

            ben = (
                self.db.query(BeneficiarioRede)
                .filter(BeneficiarioRede.id == bolsa.beneficiario_id)
                .first()
            )
            self.assertIsNotNone(ben)
            self.assertEqual(ben.email, email_bolsista)
            self.assertIsNotNone(ben.cpf_hash)
            self.assertFalse(ben.cadastro_completo)

            # Bolsista entra com Google usando o mesmo e-mail e acessa /meus-dados
            token_ben = criar_jwt(
                {
                    "sub": email_bolsista,
                    "email": email_bolsista,
                    "nome": "Maria Bolsista Teste",
                    "plataforma": False,
                }
            )
            headers_ben = {"Authorization": f"Bearer {token_ben}"}
            r_get = client.get(f"/api/membros/{self.rede_id}/meus-dados", headers=headers_ben)
            self.assertEqual(r_get.status_code, 200, r_get.text)
            body_get = r_get.json()
            self.assertTrue(body_get["eh_beneficiario"])
            self.assertEqual(body_get["papel"], "beneficiario")
            self.assertEqual(len(body_get["bolsas"]), 1)
            self.assertTrue(body_get["beneficiario"]["cpf_registrado"])
            self.assertFalse(body_get["perfil_completo"])

            # Bolsa OUT exige a procuração no Brasil anexada (arquivo já enviado)
            arq_procuracao = Arquivo(
                id=uuid.uuid4(),
                nome_original="procuracao.pdf",
                caminho_relativo=f"{uuid.uuid4()}.pdf",
                mime_type="application/pdf",
                tamanho_bytes=1024,
                rede_id=self.rede_id,
            )
            self.db.add(arq_procuracao)
            self.db.commit()

            r_put = client.put(
                f"/api/membros/{self.rede_id}/meus-dados",
                headers=headers_ben,
                json={
                    "procuracao_arquivo_id": str(arq_procuracao.id),
                    "nome": "Maria Bolsista Completa",
                    "cargo": "Doutoranda",
                    "vinculo": "discente",
                    "regime_vinculo": "discente",
                    "orcid": "0000-0002-1825-0097",
                    "lattes": "https://lattes.cnpq.br/1234567890123456",
                    "data_nascimento": "1995-07-12",
                    "telefone": "+55 62 99999-0000",
                    "nacionalidade": "Brasileira",
                    "pais_residencia": "Brasil",
                    "situacao_migratoria": "brasileiro_nato_naturalizado",
                    "cep_brasil": "74690-900",
                    "cidade_brasil": "Goiânia",
                    "uf_brasil": "GO",
                    "endereco_brasil": "Rua Teste, 100 - Goiânia/GO",
                    "endereco_profissional": "Av. Esperança, s/n - Campus Samambaia, UFG",
                    "banco": "Banco do Brasil",
                    "agencia": "1234-5",
                    "conta": "98765-0",
                    "tipo_conta_bancaria": "conta_corrente_individual",
                    "procurador_nome": "Carlos Procurador Teste",
                    "procurador_documento": "111.444.777-35",
                    "genero": "feminino",
                    "raca_cor": "parda",
                    "faixa_socioeconomica": "C",
                    "beneficiario_acoes_afirmativas": True,
                    "aceite_domicilio_eletronico": True,
                    "consentimento_lgpd": True,
                },
            )
            self.assertEqual(r_put.status_code, 200, r_put.text)
            self.assertTrue(r_put.json()["dados"]["perfil_completo"])

            self.db.expire_all()
            ben_apos = (
                self.db.query(BeneficiarioRede)
                .filter(BeneficiarioRede.id == bolsa.beneficiario_id)
                .first()
            )
            self.assertTrue(ben_apos.cadastro_completo)
            self.assertEqual(ben_apos.telefone, "+55 62 99999-0000")
            self.assertEqual(ben_apos.banco, "Banco do Brasil")
            self.assertEqual(ben_apos.agencia, "1234-5")
            self.assertEqual(ben_apos.conta, "98765-0")
            self.assertEqual(ben_apos.tipo_conta_bancaria, "conta_corrente_individual")
            self.assertEqual(ben_apos.cep_brasil, "74690-900")
            self.assertEqual(ben_apos.cidade_brasil, "Goiânia")
            self.assertEqual(ben_apos.uf_brasil, "GO")
            self.assertEqual(ben_apos.procurador_nome, "Carlos Procurador Teste")
            self.assertEqual(ben_apos.raca_cor, "parda")
            self.assertEqual(ben_apos.faixa_socioeconomica, "C")
            self.assertTrue(ben_apos.aceite_domicilio_eletronico)
            self.assertIsNotNone(ben_apos.data_consentimento)
            self.assertTrue(ben_apos.beneficiario_acoes_afirmativas)
            self.assertFalse(ben_apos.has_pendencia_orcid)
            self.assertFalse(ben_apos.has_pendencia_lattes)
        finally:
            self.db.query(BolsaMobilidade).filter(BolsaMobilidade.rede_id == self.rede_id).delete()
            self.db.execute(
                sql_text("DELETE FROM beneficiarios WHERE rede_id = :r AND LOWER(email) = :e"),
                {"r": self.rede_id, "e": email_bolsista},
            )
            self.db.execute(
                sql_text("DELETE FROM membros_rede WHERE rede_id = :r AND LOWER(email) = :e"),
                {"r": self.rede_id, "e": email_bolsista},
            )
            self.db.execute(
                sql_text("DELETE FROM usuarios WHERE LOWER(email) = :e"),
                {"e": email_bolsista},
            )
            self.db.commit()


if __name__ == "__main__":
    unittest.main()
