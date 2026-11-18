# -*- coding: utf-8 -*-
"""
test_onda1_1b_composicao_elegibilidade.py — Testes de verificação e integridade
da Onda 1.B (passos 1.B.1 a 1.B.8):
  - 1.B.1 (GC-001): diagnostico_ies (regiao, uf_sede, municipio_sede, CHECK e índice único de coordenadora).
  - 1.B.2 (GC-002): governanca_ies (ppgs_nota_3, ppgs_nota_4, ppgs_total_porte e CHECK >= 0).
  - 1.B.3 (GC-012 / DIM-009): catalogo_idhm_municipio, tema_ppg (nota 'A', elegivel_fomento,
    idhm_ate_0699 GENERATED, constraints, índice único) e endpoint validar-ppgs.
  - 1.B.4 (GC-004): projeto (15 colunas, ck_projeto_regime_vinculo, uq_projeto_coordenador_rede)
    e tema (4 colunas, ck_tema_coordenador_aposentado).
  - 1.B.5 (GC-010): membros_comite (4 colunas e índice parcial único uq_membros_comite_ies_papel).
  - 1.B.6 (GC-013): plano_governanca (7 colunas de texto e persistência).
  - 1.B.7 (GC-003 / SEG-003): editais_internos (9 colunas) e FK bolsas_mobilidade.edital_interno_id.
  - 1.B.8 (ARQ-004): eixos faltantes em acordos_cooperacao, tema, comites, diagnostico_swot,
    beneficiarios, bolsas_cotas e 3 índices idx_axis_*.
"""

import unittest
import uuid
from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    BolsaMobilidade,
    ComiteRede,
    DiagnosticoIes,
    EditalInterno,
    GovernancaIes,
    MembroComite,
    PainelConfig,
    PlanoGovernanca,
    Projeto,
    Tema,
    TemaPpg,
)


class TestOnda1BComposicaoElegibilidade(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()
        self.rede_id = "gaia"
        token = criar_jwt(
            {
                "sub": "vitor_salgado@ufg.br",
                "email": "vitor_salgado@ufg.br",
                "papel": "comite_administrativo",
                "plataforma": False,
            }
        )
        self.headers = {"Authorization": f"Bearer {token}"}
        self.client = TestClient(app)

    def tearDown(self):
        self.db.close()

    def _colunas_tabela(self, tabela: str) -> set[str]:
        rows = self.db.execute(
            text(
                """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tabela
                """
            ),
            {"tabela": tabela},
        ).fetchall()
        return {row[0] for row in rows}

    # ── 1.B.1 (GC-001) ─────────────────────────────────────────────────

    def test_1b1_diagnostico_ies_regiao_e_coordenadora_unica(self):
        """Verifica colunas regiao/uf_sede/municipio_sede, ck_diagnostico_ies_regiao e uq_diagnostico_ies_coordenadora."""
        colunas = self._colunas_tabela("diagnostico_ies")
        esperadas = {"regiao", "uf_sede", "municipio_sede"}
        self.assertTrue(
            esperadas.issubset(colunas),
            f"Colunas ausentes em diagnostico_ies: {esperadas - colunas}",
        )

        sufixo = uuid.uuid4().hex[:8]
        rede_tmp = f"rede_1b1_{sufixo}"
        try:
            self.db.add(PainelConfig(rede_id=rede_tmp))
            self.db.commit()

            # Região inválida deve violar ck_diagnostico_ies_regiao
            ies_invalida = DiagnosticoIes(
                ies=f"IES_INV_{sufixo}",
                rede_id=rede_tmp,
                is_coordenadora=False,
                regiao="INVALIDA",
            )
            self.db.add(ies_invalida)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Primeira coordenadora deve persistir normalmente
            ies_coord1 = DiagnosticoIes(
                ies=f"IES_C1_{sufixo}",
                rede_id=rede_tmp,
                is_coordenadora=True,
                regiao="CENTRO_OESTE",
                uf_sede="GO",
                municipio_sede="Goiânia",
            )
            self.db.add(ies_coord1)
            self.db.commit()

            # Segunda coordenadora na mesma rede deve violar uq_diagnostico_ies_coordenadora
            ies_coord2 = DiagnosticoIes(
                ies=f"IES_C2_{sufixo}",
                rede_id=rede_tmp,
                is_coordenadora=True,
                regiao="SUDESTE",
                uf_sede="SP",
                municipio_sede="São Paulo",
            )
            self.db.add(ies_coord2)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(DiagnosticoIes).filter(DiagnosticoIes.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.query(PainelConfig).filter(PainelConfig.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.B.2 (GC-002) ─────────────────────────────────────────────────

    def test_1b2_governanca_ies_ppgs_notas_3_4_e_check(self):
        """Verifica ppgs_nota_3, ppgs_nota_4, ppgs_total_porte e ck_governanca_ies_ppgs_notas_3_4."""
        colunas = self._colunas_tabela("governanca_ies")
        esperadas = {"ppgs_nota_3", "ppgs_nota_4", "ppgs_total_porte"}
        self.assertTrue(
            esperadas.issubset(colunas),
            f"Colunas ausentes em governanca_ies: {esperadas - colunas}",
        )

        sufixo = uuid.uuid4().hex[:8]
        gov_ok_id = uuid.uuid4()
        gov_neg_id = uuid.uuid4()
        try:
            gov_ok = GovernancaIes(
                id=gov_ok_id,
                rede_id=self.rede_id,
                ies=f"IES_1B2_{sufixo}",
                ano=2026,
                ppgs_nota_3=2,
                ppgs_nota_4=3,
                ppgs_nota_5=1,
                ppgs_total_porte=6,
            )
            self.db.add(gov_ok)
            self.db.commit()

            gov_neg = GovernancaIes(
                id=gov_neg_id,
                rede_id=self.rede_id,
                ies=f"IES_1B2_NEG_{sufixo}",
                ano=2026,
                ppgs_nota_3=-1,
                ppgs_nota_4=0,
            )
            self.db.add(gov_neg)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(GovernancaIes).filter(
                GovernancaIes.id.in_([gov_ok_id, gov_neg_id])
            ).delete(synchronize_session=False)
            self.db.commit()

    # ── 1.B.3 (GC-012 / DIM-009) ───────────────────────────────────────

    def test_1b3_tema_ppg_nota_a_idhm_generated_e_catalogo(self):
        """Verifica catalogo_idhm_municipio, nota 'A', idhm_ate_0699, constraints e validar-ppgs."""
        cat_cols = self._colunas_tabela("catalogo_idhm_municipio")
        self.assertTrue(
            {"codigo_ibge", "municipio", "uf", "idhm", "ano_referencia"}.issubset(cat_cols),
            "Tabela catalogo_idhm_municipio não possui as colunas esperadas.",
        )
        qtd_cat = self.db.execute(text("SELECT COUNT(*) FROM catalogo_idhm_municipio")).scalar()
        self.assertGreaterEqual(qtd_cat, 8, "catalogo_idhm_municipio deve estar populada.")

        sufixo = uuid.uuid4().hex[:8]
        tema_nome = f"Tema Teste 1B3 {sufixo}"
        tema_api = f"Tema API 1B3 {sufixo}"
        ppg_ids: list[uuid.UUID] = []
        try:
            # 1) nota='A' com elegivel_fomento=False + idhm_municipio=0.650 -> idhm_ate_0699=True
            id_a = uuid.uuid4()
            ppg_ids.append(id_a)
            p_a = TemaPpg(
                id=id_a,
                rede_id=self.rede_id,
                tema_nome=tema_nome,
                ies="UFG",
                codigo_ppg=f"PPG-A-{sufixo}",
                nome_ppg="PPG Nota A",
                nota="A",
                elegivel_fomento=False,
                situacao_ppg="em_funcionamento",
                idhm_municipio=0.650,
            )
            self.db.add(p_a)
            self.db.commit()
            self.db.refresh(p_a)
            self.assertIs(p_a.idhm_ate_0699, True)

            # 2) idhm_municipio=0.750 -> idhm_ate_0699=False
            id_5 = uuid.uuid4()
            ppg_ids.append(id_5)
            p_5 = TemaPpg(
                id=id_5,
                rede_id=self.rede_id,
                tema_nome=tema_nome,
                ies="UFG",
                codigo_ppg=f"PPG-5-{sufixo}",
                nome_ppg="PPG Nota 5",
                nota="5",
                elegivel_fomento=True,
                situacao_ppg="em_funcionamento",
                idhm_municipio=0.750,
            )
            self.db.add(p_5)
            self.db.commit()
            self.db.refresh(p_5)
            self.assertIs(p_5.idhm_ate_0699, False)

            # 3) nota='A' com elegivel_fomento=True deve falhar (ck_tema_ppg_elegivel_nota_a)
            p_a_invalido = TemaPpg(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome=tema_nome,
                ies="UFG",
                codigo_ppg=f"PPG-AINV-{sufixo}",
                nome_ppg="PPG Nota A Invalido",
                nota="A",
                elegivel_fomento=True,
                situacao_ppg="em_funcionamento",
            )
            self.db.add(p_a_invalido)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 4) Duplicata (rede_id, codigo_ppg, tema_nome) deve falhar (uq_tema_ppg_codigo_rede)
            p_dup = TemaPpg(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome=tema_nome,
                ies="UFG",
                codigo_ppg=f"PPG-A-{sufixo}",
                nome_ppg="PPG Duplicado",
                nota="4",
                elegivel_fomento=True,
                situacao_ppg="em_funcionamento",
            )
            self.db.add(p_dup)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 5) situacao_ppg='desativado' deve falhar (ck_tema_ppg_em_funcionamento)
            p_desat = TemaPpg(
                id=uuid.uuid4(),
                rede_id=self.rede_id,
                tema_nome=tema_nome,
                ies="UFG",
                codigo_ppg=f"PPG-DESAT-{sufixo}",
                nome_ppg="PPG Desativado",
                nota="5",
                elegivel_fomento=True,
                situacao_ppg="desativado",
            )
            self.db.add(p_desat)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # 6) Compatibilidade dos endpoints POST /ppgs e GET /validar-ppgs com nota='5' e nota='A'
            self.db.add(Tema(nome=tema_api, rede_id=self.rede_id))
            self.db.commit()

            res_post_a = self.client.post(
                f"/api/planejamento/{self.rede_id}/temas/{tema_api}/ppgs",
                json={
                    "tema_nome": tema_api,
                    "ies": "UFG",
                    "codigo_ppg": f"API-A-{sufixo}",
                    "nome_ppg": "PPG API Nota A",
                    "nota": "A",
                    "is_ies_coordenadora": True,
                },
                headers=self.headers,
            )
            self.assertEqual(res_post_a.status_code, 201, res_post_a.text)
            ppg_ids.append(uuid.UUID(res_post_a.json()["id"]))

            res_post_5 = self.client.post(
                f"/api/planejamento/{self.rede_id}/temas/{tema_api}/ppgs",
                json={
                    "tema_nome": tema_api,
                    "ies": "UFG",
                    "codigo_ppg": f"API-5-{sufixo}",
                    "nome_ppg": "PPG API Nota 5",
                    "nota": 5,
                    "is_ies_coordenadora": True,
                },
                headers=self.headers,
            )
            self.assertEqual(res_post_5.status_code, 201, res_post_5.text)
            ppg_ids.append(uuid.UUID(res_post_5.json()["id"]))

            res_val = self.client.get(
                f"/api/planejamento/{self.rede_id}/temas/{tema_api}/validar-ppgs",
                headers=self.headers,
            )
            self.assertEqual(res_val.status_code, 200, res_val.text)
            self.assertTrue(res_val.json()["atende_regra"], res_val.text)
        finally:
            self.db.rollback()
            if ppg_ids:
                self.db.query(TemaPpg).filter(TemaPpg.id.in_(ppg_ids)).delete(
                    synchronize_session=False
                )
            self.db.query(Tema).filter(
                Tema.rede_id == self.rede_id,
                Tema.nome == tema_api,
            ).delete(synchronize_session=False)
            self.db.commit()

    # ── 1.B.4 (GC-004) ─────────────────────────────────────────────────

    def test_1b4_projeto_e_tema_elegibilidade_coordenador(self):
        """Verifica 15 colunas em projeto, ck_projeto_regime_vinculo, uq_projeto_coordenador_rede e 4 colunas + CHECK em tema."""
        cols_proj = self._colunas_tabela("projeto")
        esperadas_proj = {
            "coordenador_cpf",
            "coordenador_beneficiario_id",
            "data_titulacao_doutorado",
            "regime_vinculo",
            "ppg_vinculado",
            "declaracao_nacionalidade",
            "declaracao_militar",
            "declaracao_eleitoral",
            "declaracao_sem_impedimento_saida",
            "declaracao_sem_restricao_cadin",
            "declaracao_adimplente_capes",
            "vigencia_inicio",
            "vigencia_fim",
            "numero_auxpe",
            "arquivo_id",
        }
        self.assertTrue(
            esperadas_proj.issubset(cols_proj),
            f"Colunas ausentes em projeto: {esperadas_proj - cols_proj}",
        )

        cols_tema = self._colunas_tabela("tema")
        esperadas_tema = {
            "coordenador_cpf",
            "coordenador_regime_vinculo",
            "coordenador_ppg",
            "coordenador_aposentado",
        }
        self.assertTrue(
            esperadas_tema.issubset(cols_tema),
            f"Colunas ausentes em tema: {esperadas_tema - cols_tema}",
        )

        sufixo = uuid.uuid4().hex[:8]
        rede_tmp = f"rede_1b4_{sufixo}"
        cpf_coord = f"111.{sufixo[:3]}.{sufixo[3:6]}-00"
        try:
            self.db.add(PainelConfig(rede_id=rede_tmp))
            self.db.commit()

            # Regime inválido em projeto deve violar ck_projeto_regime_vinculo
            proj_inv = Projeto(
                id=f"proj_inv_{sufixo}",
                rede_id=rede_tmp,
                tema_id="tema_1",
                titulo="Projeto Regime Inválido",
                regime_vinculo="temporario",
            )
            self.db.add(proj_inv)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Primeiro projeto com coordenador_cpf válido
            proj_ok = Projeto(
                id=f"proj_ok_{sufixo}",
                rede_id=rede_tmp,
                tema_id="tema_1",
                titulo="Projeto Válido",
                coordenador_cpf=cpf_coord,
                regime_vinculo="efetivo_permanente",
            )
            self.db.add(proj_ok)
            self.db.commit()

            # Segundo projeto com mesmo coordenador_cpf na mesma rede deve violar uq_projeto_coordenador_rede
            proj_dup = Projeto(
                id=f"proj_dup_{sufixo}",
                rede_id=rede_tmp,
                tema_id="tema_2",
                titulo="Projeto Coordenador Duplicado",
                coordenador_cpf=cpf_coord,
                regime_vinculo="efetivo_permanente",
            )
            self.db.add(proj_dup)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Tema com coordenador_aposentado=True deve violar ck_tema_coordenador_aposentado
            tema_apos = Tema(
                nome=f"Tema Aposentado {sufixo}",
                rede_id=rede_tmp,
                coordenador_aposentado=True,
            )
            self.db.add(tema_apos)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(Projeto).filter(Projeto.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.query(Tema).filter(Tema.rede_id == rede_tmp).delete(synchronize_session=False)
            self.db.query(PainelConfig).filter(PainelConfig.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.B.5 (GC-010) ─────────────────────────────────────────────────

    def test_1b5_membros_comite_paridade_unique_index(self):
        """Verifica 4 colunas em membros_comite e uq_membros_comite_ies_papel para ativos vs inativos."""
        colunas = self._colunas_tabela("membros_comite")
        esperadas = {
            "nacionalidade",
            "possui_visto_permanente",
            "data_comunicacao_capes",
            "indicado_por_reuniao_id",
        }
        self.assertTrue(
            esperadas.issubset(colunas),
            f"Colunas ausentes em membros_comite: {esperadas - colunas}",
        )

        sufixo = uuid.uuid4().hex[:8]
        comite_id = uuid.uuid4()
        try:
            comite = ComiteRede(
                id=comite_id,
                rede_id=self.rede_id,
                tipo_comite="GESTOR",
                descricao=f"Comite Teste 1B5 {sufixo}",
            )
            self.db.add(comite)
            self.db.commit()

            m_ativo1 = MembroComite(
                id=uuid.uuid4(),
                comite_id=comite_id,
                instituicao_id="UFG",
                nome_representante="Representante 1",
                papel_comite="MEMBRO_PRO_REITORIA",
                status="ativo",
                nacionalidade="Brasileira",
            )
            self.db.add(m_ativo1)
            self.db.commit()

            # Segundo ativo com mesmo (comite_id, instituicao_id, MEMBRO_PRO_REITORIA) deve falhar
            m_ativo2 = MembroComite(
                id=uuid.uuid4(),
                comite_id=comite_id,
                instituicao_id="UFG",
                nome_representante="Representante 2",
                papel_comite="MEMBRO_PRO_REITORIA",
                status="ativo",
            )
            self.db.add(m_ativo2)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()

            # Inativo com mesmo (comite_id, instituicao_id, MEMBRO_PRO_REITORIA) deve ser permitido
            m_inativo = MembroComite(
                id=uuid.uuid4(),
                comite_id=comite_id,
                instituicao_id="UFG",
                nome_representante="Representante Anterior",
                papel_comite="MEMBRO_PRO_REITORIA",
                status="inativo",
            )
            self.db.add(m_inativo)
            self.db.commit()

            # Segundo ativo MEMBRO_RI na mesma IES também deve ser bloqueado
            m_ri1 = MembroComite(
                id=uuid.uuid4(),
                comite_id=comite_id,
                instituicao_id="UFG",
                nome_representante="RI 1",
                papel_comite="MEMBRO_RI",
                status="ativo",
            )
            self.db.add(m_ri1)
            self.db.commit()

            m_ri2 = MembroComite(
                id=uuid.uuid4(),
                comite_id=comite_id,
                instituicao_id="UFG",
                nome_representante="RI 2",
                papel_comite="MEMBRO_RI",
                status="ativo",
            )
            self.db.add(m_ri2)
            with self.assertRaises(IntegrityError):
                self.db.commit()
            self.db.rollback()
        finally:
            self.db.rollback()
            self.db.query(MembroComite).filter(MembroComite.comite_id == comite_id).delete(
                synchronize_session=False
            )
            self.db.query(ComiteRede).filter(ComiteRede.id == comite_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.B.6 (GC-013) ─────────────────────────────────────────────────

    def test_1b6_plano_governanca_7_colunas(self):
        """Verifica existência e persistência das 7 novas colunas em plano_governanca."""
        colunas = self._colunas_tabela("plano_governanca")
        esperadas = {
            "compartilhamento_conhecimento_sociedade",
            "compartilhamento_praticas_gestao",
            "justificativa_composicao_rede",
            "responsabilidades_comite_gestor",
            "responsabilidades_comite_administrativo",
            "responsabilidades_coordenadores_tema",
            "controle_monitoramento",
        }
        self.assertTrue(
            esperadas.issubset(colunas),
            f"Colunas ausentes em plano_governanca: {esperadas - colunas}",
        )

        sufixo = uuid.uuid4().hex[:8]
        rede_tmp = f"rede_1b6_{sufixo}"
        try:
            self.db.add(PainelConfig(rede_id=rede_tmp))
            self.db.commit()

            pg = PlanoGovernanca(
                id=uuid.uuid4(),
                rede_id=rede_tmp,
                compartilhamento_conhecimento_sociedade="Divulgação científica aberta",
                compartilhamento_praticas_gestao="Reuniões trimestrais",
                justificativa_composicao_rede="Complementaridade regional",
                responsabilidades_comite_gestor="Deliberar prioridades",
                responsabilidades_comite_administrativo="Acompanhar execução",
                responsabilidades_coordenadores_tema="Articular PPGs",
                controle_monitoramento="Indicadores semestrais",
            )
            self.db.add(pg)
            self.db.commit()
            self.db.expire_all()

            pg_db = (
                self.db.query(PlanoGovernanca).filter(PlanoGovernanca.rede_id == rede_tmp).first()
            )
            self.assertIsNotNone(pg_db)
            self.assertEqual(
                pg_db.compartilhamento_conhecimento_sociedade, "Divulgação científica aberta"
            )
            self.assertEqual(pg_db.controle_monitoramento, "Indicadores semestrais")
        finally:
            self.db.rollback()
            self.db.query(PlanoGovernanca).filter(PlanoGovernanca.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.query(PainelConfig).filter(PainelConfig.rede_id == rede_tmp).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.B.7 (GC-003 / SEG-003) ───────────────────────────────────────

    def test_1b7_editais_internos_e_bolsas_vinculo(self):
        """Verifica as 9 colunas em editais_internos e a FK bolsas_mobilidade.edital_interno_id."""
        cols_edital = self._colunas_tabela("editais_internos")
        esperadas_edital = {
            "criterios_merito",
            "criterios_inelegibilidade",
            "prazo_recurso_dias",
            "data_limite_recurso",
            "qtd_recursos_interpostos",
            "data_resposta_recursos",
            "arquivo_decisao_recursos_id",
            "meios_divulgacao",
            "declaracao_lei_15124",
        }
        self.assertTrue(
            esperadas_edital.issubset(cols_edital),
            f"Colunas ausentes em editais_internos: {esperadas_edital - cols_edital}",
        )

        cols_bolsa = self._colunas_tabela("bolsas_mobilidade")
        self.assertIn("edital_interno_id", cols_bolsa)

        edital_id = uuid.uuid4()
        bolsa_id = uuid.uuid4()
        try:
            edital = EditalInterno(
                id=edital_id,
                rede_id=self.rede_id,
                titulo="Edital Teste 1B7",
                criterios_merito="Qualidade acadêmica",
                criterios_inelegibilidade="Pendência CAPES",
                prazo_recurso_dias=5,
                data_limite_recurso=date(2026, 6, 30),
                qtd_recursos_interpostos=0,
                meios_divulgacao=["portal_ies", "diario_oficial"],
                declaracao_lei_15124=True,
            )
            self.db.add(edital)
            self.db.commit()

            bolsa = BolsaMobilidade(
                id=bolsa_id,
                rede_id=self.rede_id,
                instituicao_id="UFG",
                modalidade="DOUTORADO_SANDUICHE",
                tipo_fluxo="OUT",
                origem_registro="MANUAL_EXTERNO",
                edital_interno_id=edital_id,
            )
            self.db.add(bolsa)
            self.db.commit()
            self.db.expire_all()

            bolsa_db = self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).first()
            self.assertIsNotNone(bolsa_db)
            self.assertEqual(bolsa_db.edital_interno_id, edital_id)
        finally:
            self.db.rollback()
            self.db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).delete(
                synchronize_session=False
            )
            self.db.query(EditalInterno).filter(EditalInterno.id == edital_id).delete(
                synchronize_session=False
            )
            self.db.commit()

    # ── 1.B.8 (ARQ-004) ─────────────────────────────────────────────────

    def test_1b8_eixos_faltantes_e_indices(self):
        """Verifica colunas de eixos faltantes e os 3 índices idx_axis_*."""
        esperadas_por_tabela = {
            "acordos_cooperacao": {"ano"},
            "tema": {"ano_referencia", "arquivo_id"},
            "comites": {"ano_vigencia", "arquivo_ato_criacao_id"},
            "diagnostico_swot": {"ano_referencia"},
            "beneficiarios": {"tema_id", "ano", "arquivo_id"},
            "bolsas_cotas": {"arquivo_id"},
        }
        for tabela, cols_esp in esperadas_por_tabela.items():
            cols_atuais = self._colunas_tabela(tabela)
            self.assertTrue(
                cols_esp.issubset(cols_atuais),
                f"Colunas ausentes em {tabela}: {cols_esp - cols_atuais}",
            )

        indices_esperados = [
            ("acordos_cooperacao", "idx_axis_acordos_cooperacao_ano"),
            ("beneficiarios", "idx_axis_beneficiarios_tema_id"),
            ("beneficiarios", "idx_axis_beneficiarios_ano"),
        ]
        for tabela, idx_nome in indices_esperados:
            row = self.db.execute(
                text(
                    """
                    SELECT indexname
                    FROM pg_indexes
                    WHERE schemaname = 'public'
                      AND tablename = :tabela
                      AND indexname = :idx_nome
                    """
                ),
                {"tabela": tabela, "idx_nome": idx_nome},
            ).fetchone()
            self.assertIsNotNone(row, f"Índice {idx_nome} não encontrado em {tabela}.")


if __name__ == "__main__":
    unittest.main()
