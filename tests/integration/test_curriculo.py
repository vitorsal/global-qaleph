# -*- coding: utf-8 -*-
"""
test_curriculo.py — Testes unitários e de integração para a Dimensão 3 (IoC).
Valida disciplinas, cálculo da média de matriculados (FAQ Q26), iniciativas e centro de idiomas.
"""

import unittest
from datetime import date

from app.core.database import SessionLocal
from app.models import DisciplinaIoc, IniciativaIoc
from app.schemas.curriculo import (
    TIPOS_INICIATIVA_VALIDOS,
    DisciplinaIocCreate,
    IniciativaIocCreate,
    IniciativaIocUpdate,
)
from app.schemas.diagnostico import DiagnosticoIesUpdate
from app.services import curriculo_service, diagnostico_service


class TestCurriculoIoC(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = SessionLocal()
        cls.rede_id = "demo"

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def setUp(self):
        # Limpa dados da rede de teste
        self.db.query(DisciplinaIoc).filter(DisciplinaIoc.rede_id == self.rede_id).delete()
        self.db.query(IniciativaIoc).filter(IniciativaIoc.rede_id == self.rede_id).delete()
        from sqlalchemy import text as sql_text

        for ppg in ("PPG-01", "PPG-02"):
            self.db.execute(
                sql_text(
                    "INSERT INTO ppg_rede (rede_id, codigo_ppg, criado_em) "
                    "VALUES (:r, :p, NOW()) ON CONFLICT DO NOTHING"
                ),
                {"r": self.rede_id, "p": ppg},
            )
        self.db.commit()

    def test_centro_idiomas_institucional(self):
        diag = diagnostico_service.atualizar_diagnostico(
            db=self.db,
            rede_id=self.rede_id,
            ies="UFG",
            dados=DiagnosticoIesUpdate(possui_centro_idiomas=True),
        )
        self.assertTrue(diag.possui_centro_idiomas)

        diag = diagnostico_service.atualizar_diagnostico(
            db=self.db,
            rede_id=self.rede_id,
            ies="UFG",
            dados=DiagnosticoIesUpdate(possui_centro_idiomas=False),
        )
        self.assertFalse(diag.possui_centro_idiomas)

    def test_disciplinas_e_media_4_periodos(self):
        # Cria disciplinas em 5 períodos
        # 2024-1: 10
        curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-01",
                nome="D1",
                idioma="Inglês",
                ano_letivo=2024,
                semestre=1,
                matriculados=10,
            ),
        )
        # 2024-2: 20
        curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-01",
                nome="D2",
                idioma="Inglês",
                ano_letivo=2024,
                semestre=2,
                matriculados=20,
            ),
        )
        # 2025-1: 30
        curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-01",
                nome="D3",
                idioma="Francês",
                ano_letivo=2025,
                semestre=1,
                matriculados=30,
            ),
        )
        # 2025-2: 40
        curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-02",
                nome="D4",
                idioma="Inglês",
                ano_letivo=2025,
                semestre=2,
                matriculados=40,
            ),
        )
        # 2026-1: 50
        curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-02",
                nome="D5",
                idioma="Espanhol",
                ano_letivo=2026,
                semestre=1,
                matriculados=50,
            ),
        )

        res = curriculo_service.calcular_media_matriculados(self.db, self.rede_id)
        # Os 4 mais recentes são: 2026-1 (50), 2025-2 (40), 2025-1 (30), 2024-2 (20)
        # Soma = 50 + 40 + 30 + 20 = 140
        # Média = 140 / 4.0 = 35.0
        self.assertEqual(res.total_periodos_disponiveis, 5)
        self.assertEqual(res.periodos_analisados_qtd, 4)
        self.assertEqual(res.total_matriculados, 140)
        self.assertEqual(res.media_matriculados, 35.0)

        # Valida limpeza de strings vazias (FK tema_id) e atualização parcial
        from app.schemas.curriculo import DisciplinaIocUpdate

        d_vazia = curriculo_service.criar_disciplina(
            self.db,
            self.rede_id,
            DisciplinaIocCreate(
                ppg_id="PPG-01",
                nome="Disciplina Com Tema Vazio",
                idioma="Japonês",
                ano_letivo=2026,
                semestre=2,
                matriculados=0,
                tema_id="",
                arquivo_id="",
            ),
        )
        self.assertIsNone(d_vazia.tema_id)
        self.assertIsNone(d_vazia.arquivo_id)
        d_upd = curriculo_service.atualizar_disciplina(
            self.db,
            self.rede_id,
            d_vazia.id,
            DisciplinaIocUpdate(idioma="Mandarim", tema_id=""),
        )
        self.assertEqual(d_upd.idioma, "Mandarim")
        self.assertIsNone(d_upd.tema_id)

    def test_iniciativas_e_estatisticas(self):
        # Iniciativa 1: Histórico 2017-2024
        inic1 = curriculo_service.criar_iniciativa(
            self.db,
            self.rede_id,
            IniciativaIocCreate(
                instituicao_id="UFG",
                nome="Workshop EMI",
                tipo="LINGUA_ESTRANGEIRA",
                data_inicio=date(2023, 5, 10),
                docentes=15,
                discentes=5,
                tecnicos=2,
            ),
        )
        self.assertTrue(inic1.is_periodo_historico)
        self.assertFalse(inic1.is_vigencia_edital)
        self.assertEqual(inic1.total_participantes, 22)

        # Iniciativa 2: Vigência >= 2026 com ppg_id vinculado
        inic2 = curriculo_service.criar_iniciativa(
            self.db,
            self.rede_id,
            IniciativaIocCreate(
                instituicao_id="UFG",
                ppg_id="PPG-01",
                nome="Currículo Internacional ODS",
                tipo="REFORMA_MATRIZ_CURRICULAR",
                data_inicio=date(2026, 3, 1),
                docentes=5,
                discentes=45,
                tecnicos=0,
            ),
        )
        self.assertFalse(inic2.is_periodo_historico)
        self.assertTrue(inic2.is_vigencia_edital)
        self.assertEqual(inic2.total_participantes, 50)
        self.assertEqual(inic2.ppg_id, "PPG-01")

        # Atualização recalcula ano ao mudar data_inicio e aceita limpeza de ppg_id
        inic2_upd = curriculo_service.atualizar_iniciativa(
            self.db,
            self.rede_id,
            inic2.id,
            IniciativaIocUpdate(data_inicio=date(2027, 2, 15), ppg_id=""),
        )
        self.assertEqual(inic2_upd.ano, 2027)
        self.assertIsNone(inic2_upd.ppg_id)

        est = curriculo_service.obter_estatisticas_iniciativas(self.db, self.rede_id)
        self.assertEqual(est.total_iniciativas, 2)
        self.assertEqual(est.total_participantes, 72)
        self.assertEqual(est.por_periodo["historico_2017_2024"], 1)
        self.assertEqual(est.por_periodo["vigencia_2026_mais"], 1)

    def test_iniciativas_todos_tipos_oficiais(self):
        for idx, tipo in enumerate(sorted(TIPOS_INICIATIVA_VALIDOS)):
            criada = curriculo_service.criar_iniciativa(
                self.db,
                self.rede_id,
                IniciativaIocCreate(
                    instituicao_id="UFG",
                    ppg_id="",
                    nome=f"Iniciativa {idx}",
                    tipo=tipo,
                    data_inicio=date(2026, 4, 1),
                    docentes=1,
                    discentes=2,
                    tecnicos=3,
                ),
            )
            self.assertEqual(criada.tipo, tipo)
            self.assertIsNone(criada.ppg_id)
            self.assertEqual(criada.ano, 2026)


if __name__ == "__main__":
    unittest.main()
