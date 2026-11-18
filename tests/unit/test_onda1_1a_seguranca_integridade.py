# -*- coding: utf-8 -*-
"""
test_onda1_1a_seguranca_integridade.py — Testes de verificação, reversibilidade e
integridade da Onda 1.A (passos 1.A.1 a 1.A.4):
  - 1.A.1 (ARQ-001): FKs RESTRICT + UUID em despesas, riscos e acolhimento_iah.
  - 1.A.2 (ARQ-001): Comentários DEPRECATED nas 7 colunas legadas e preenchimento
    automático de arquivo_id a partir do campo legado.
  - 1.A.3 (SEG-001): Adequação LGPD em beneficiarios (cpf_hash, expurgo de cpf
    em claro, metadados de tratamento e CHECK ck_beneficiarios_pcd).
  - 1.A.4 (FIN-007): despesas.repasse_id NOT NULL, FKs, índice idx_despesas_repasse,
    bloqueio 422 no endpoint relacional e bloqueio 400 quando soma > valor_repassado.
"""

import unittest
import uuid

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt, gerar_hash_cpf
from app.main import app
from app.models import (
    Arquivo,
    BeneficiarioRede,
    DespesaRede,
    DocumentoRede,
    Orcamento,
    RepasseRecurso,
)


class TestOnda1ASegurancaIntegridade(unittest.TestCase):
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

    # ── 1.A.1 (ARQ-001) ─────────────────────────────────────────────────

    def test_1a1_fks_arquivos_uuid_e_restrict(self):
        """Verifica no catálogo do PostgreSQL as FKs UUID ON DELETE RESTRICT para arquivos(id)."""
        esperadas = [
            ("despesas", "arquivo_id", "fk_despesas_arquivo_id"),
            ("riscos", "evidencia_arquivo_id", "fk_riscos_evidencia_arquivo_id"),
            ("acolhimento_iah", "arquivo_id", "fk_acolhimento_iah_arquivo_id"),
        ]

        for tabela, coluna, fk_nome in esperadas:
            data_type = self.db.execute(
                text(
                    """
                    SELECT data_type
                    FROM information_schema.columns
                    WHERE table_schema = 'public'
                      AND table_name = :tabela
                      AND column_name = :coluna
                    """
                ),
                {"tabela": tabela, "coluna": coluna},
            ).scalar()
            self.assertEqual(
                data_type,
                "uuid",
                f"Coluna {tabela}.{coluna} deve ser UUID (encontrado: {data_type!r}).",
            )

            fk_row = self.db.execute(
                text(
                    """
                    SELECT rc.delete_rule, tc.table_name
                    FROM information_schema.referential_constraints rc
                    JOIN information_schema.table_constraints tc
                      ON rc.constraint_name = tc.constraint_name
                     AND rc.constraint_schema = tc.constraint_schema
                    WHERE rc.constraint_schema = 'public'
                      AND rc.constraint_name = :fk_nome
                      AND tc.table_name = :tabela
                    """
                ),
                {"fk_nome": fk_nome, "tabela": tabela},
            ).fetchone()
            self.assertIsNotNone(fk_row, f"Constraint {fk_nome} não encontrada em {tabela}.")
            self.assertEqual(
                fk_row.delete_rule,
                "RESTRICT",
                f"Constraint {fk_nome} deve ter delete_rule = 'RESTRICT'.",
            )

    # ── 1.A.2 (ARQ-001) ─────────────────────────────────────────────────

    def test_1a2_comentarios_deprecated_e_preenchimento_arquivo_id(self):
        """Verifica comentários DEPRECATED nas 7 colunas legadas e backfill automático de arquivo_id."""
        colunas_deprecated = [
            ("documentos", "arquivo"),
            ("reunioes", "arquivo_ata"),
            ("termos", "arquivo_assinado"),
            ("plano_acao_pei", "arquivo"),
            ("plano_acao_pei", "tamanho"),
            ("contrapartidas", "arquivo_url"),
            ("marcos_governanca", "arquivo_comprobatorio_url"),
        ]

        for tabela, coluna in colunas_deprecated:
            comentario = self.db.execute(
                text(
                    """
                    SELECT col_description(('public.' || :tabela)::regclass, a.attnum)
                    FROM pg_attribute a
                    JOIN pg_class c ON c.oid = a.attrelid
                    JOIN pg_namespace n ON n.oid = c.relnamespace
                    WHERE n.nspname = 'public'
                      AND c.relname = :tabela
                      AND a.attname = :coluna
                    """
                ),
                {"tabela": tabela, "coluna": coluna},
            ).scalar()
            self.assertIsNotNone(comentario, f"Comentário ausente em {tabela}.{coluna}.")
            self.assertIn(
                "DEPRECATED",
                comentario,
                f"Comentário de {tabela}.{coluna} deve conter 'DEPRECATED' (atual: {comentario!r}).",
            )

        arq_id = uuid.uuid4()
        doc_id = None
        try:
            arq = Arquivo(
                id=arq_id,
                nome_original="teste_onda1_1a2.pdf",
                caminho_relativo=f"gaia/documentos/{arq_id}.pdf",
                mime_type="application/pdf",
                tamanho_bytes=128,
            )
            self.db.add(arq)
            self.db.commit()

            res = self.client.post(
                f"/api/{self.rede_id}/documentos",
                json={
                    "titulo": f"Doc Teste 1.A.2 {arq_id}",
                    "tipo": "oficio",
                    "arquivo": str(arq_id),
                },
                headers=self.headers,
            )
            self.assertIn(res.status_code, (200, 201), res.text)
            body = res.json()
            doc_id = uuid.UUID(body["id"])

            self.db.expire_all()
            doc_db = self.db.query(DocumentoRede).filter(DocumentoRede.id == doc_id).first()
            self.assertIsNotNone(doc_db)
            self.assertEqual(
                doc_db.arquivo_id,
                arq_id,
                "arquivo_id deve ser preenchido automaticamente a partir do campo legado arquivo.",
            )
        finally:
            if doc_id is not None:
                self.db.query(DocumentoRede).filter(DocumentoRede.id == doc_id).delete()
            self.db.query(Arquivo).filter(Arquivo.id == arq_id).delete()
            self.db.commit()

    # ── 1.A.3 (SEG-001) ─────────────────────────────────────────────────

    def test_1a3_beneficiarios_lgpd_schema_e_expurgo_cpf(self):
        """Verifica colunas LGPD, ck_beneficiarios_pcd, expurgo de CPF em claro e hash HMAC."""
        colunas_lgpd = {
            "cpf_hash",
            "base_legal_tratamento",
            "finalidade_tratamento",
            "data_consentimento",
            "data_expurgo_prevista",
        }
        encontradas = {
            row[0]
            for row in self.db.execute(
                text(
                    """
                    SELECT column_name
                    FROM information_schema.columns
                    WHERE table_schema = 'public'
                      AND table_name = 'beneficiarios'
                    """
                )
            ).fetchall()
        }
        self.assertTrue(
            colunas_lgpd.issubset(encontradas),
            f"Colunas LGPD ausentes em beneficiarios: {colunas_lgpd - encontradas}",
        )

        ck_row = self.db.execute(
            text(
                """
                SELECT conname
                FROM pg_constraint c
                JOIN pg_class t ON t.oid = c.conrelid
                JOIN pg_namespace n ON n.oid = t.relnamespace
                WHERE n.nspname = 'public'
                  AND t.relname = 'beneficiarios'
                  AND c.conname = 'ck_beneficiarios_pcd'
                  AND c.contype = 'c'
                """
            )
        ).fetchone()
        self.assertIsNotNone(ck_row, "Constraint ck_beneficiarios_pcd não encontrada.")

        idx_row = self.db.execute(
            text(
                """
                SELECT indexname
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND tablename = 'beneficiarios'
                  AND indexname = 'idx_beneficiarios_cpf_hash'
                """
            )
        ).fetchone()
        self.assertIsNotNone(idx_row, "Índice idx_beneficiarios_cpf_hash não encontrado.")

        cpf_claro = "123.456.789-00"
        criados_ids: list[uuid.UUID] = []
        try:
            res1 = self.client.post(
                f"/api/{self.rede_id}/beneficiarios",
                json={
                    "nome": "Beneficiário Teste LGPD 1",
                    "cpf": cpf_claro,
                    "pcd": "  FISICA ",
                    "base_legal_tratamento": "execucao_politica_publica",
                },
                headers=self.headers,
            )
            self.assertIn(res1.status_code, (200, 201), res1.text)
            id1 = uuid.UUID(res1.json()["id"])
            criados_ids.append(id1)

            res2 = self.client.post(
                f"/api/{self.rede_id}/beneficiarios",
                json={
                    "nome": "Beneficiário Teste LGPD 2",
                    "cpf": cpf_claro,
                    "pcd": "valor_invalido_xyz",
                },
                headers=self.headers,
            )
            self.assertIn(res2.status_code, (200, 201), res2.text)
            id2 = uuid.UUID(res2.json()["id"])
            criados_ids.append(id2)

            self.db.expire_all()
            b1 = self.db.query(BeneficiarioRede).filter(BeneficiarioRede.id == id1).first()
            b2 = self.db.query(BeneficiarioRede).filter(BeneficiarioRede.id == id2).first()
            self.assertIsNotNone(b1)
            self.assertIsNotNone(b2)
            self.assertIsNone(b1.cpf, "CPF em claro deve ser expurgado (None).")
            self.assertEqual(b1.cpf_hash, gerar_hash_cpf(cpf_claro))
            self.assertEqual(b1.pcd, "fisica")
            self.assertEqual(b2.pcd, "nao_declarado")
        finally:
            if criados_ids:
                self.db.query(BeneficiarioRede).filter(BeneficiarioRede.id.in_(criados_ids)).delete(
                    synchronize_session=False
                )
                self.db.commit()

    # ── 1.A.4 (FIN-007) ─────────────────────────────────────────────────

    def test_1a4_despesas_repasse_fk_e_teto_repasse(self):
        """Verifica schema de despesas.repasse_id, bloqueio 422 sem repasse_id e teto FIN-007."""
        col_row = self.db.execute(
            text(
                """
                SELECT data_type, is_nullable
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'despesas'
                  AND column_name = 'repasse_id'
                """
            )
        ).fetchone()
        self.assertIsNotNone(col_row, "Coluna despesas.repasse_id não encontrada.")
        self.assertEqual(col_row.data_type, "uuid")
        self.assertEqual(col_row.is_nullable, "NO")

        idx_row = self.db.execute(
            text(
                """
                SELECT indexname
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND tablename = 'despesas'
                  AND indexname = 'idx_despesas_repasse'
                """
            )
        ).fetchone()
        self.assertIsNotNone(idx_row, "Índice idx_despesas_repasse não encontrado.")

        for fk_nome in ("fk_despesas_repasse", "fk_despesas_orcamento", "fk_despesas_projeto"):
            fk_row = self.db.execute(
                text(
                    """
                    SELECT constraint_name
                    FROM information_schema.referential_constraints
                    WHERE constraint_schema = 'public'
                      AND constraint_name = :fk_nome
                    """
                ),
                {"fk_nome": fk_nome},
            ).fetchone()
            self.assertIsNotNone(fk_row, f"FK {fk_nome} não encontrada.")

        # Endpoint relacional POST /api/gaia/despesas sem repasse_id -> 422
        res_422 = self.client.post(
            f"/api/{self.rede_id}/despesas",
            json={"valor": 100.0, "data_despesa": "2026-06-01", "tipo_despesa": "custeio"},
            headers=self.headers,
        )
        self.assertEqual(res_422.status_code, 422, res_422.text)

        # Fluxo FIN-007 via registrarOrcamento + registrarRepasse + registrarDespesa
        sufixo = uuid.uuid4().hex[:8]
        orc_nome = f"Tema Teste FIN007 {sufixo}"
        num_proc = f"23038.{int(sufixo[:6], 16) % 900000 + 100000}/2026-01"
        comp_1 = f"NF-FIN007-A-{sufixo}"
        comp_2 = f"NF-FIN007-B-{sufixo}"

        orc_id = None
        repasse_doc_id = None
        repasse_uuid = None
        desp_doc_ids: list[str] = []

        try:
            res_orc = self.client.post(
                "/api/functions/registrarOrcamento",
                json={
                    "rede": self.rede_id,
                    "exercicio": 2026,
                    "fonte": "capes",
                    "nivel": "tema",
                    "escopo": "tema",
                    "nome": orc_nome,
                    "rubrica": "manutencao_projetos",
                    "ies": "UFG",
                    "tema": orc_nome,
                    "aprovado": 5000.0,
                },
                headers=self.headers,
            )
            self.assertEqual(res_orc.status_code, 200, res_orc.text)
            orc_id = res_orc.json()["dados"]["orcamento_id"]

            res_rep = self.client.post(
                "/api/functions/registrarRepasse",
                json={
                    "rede": self.rede_id,
                    "tipo_instrumento": "ted",
                    "numero_processo": num_proc,
                    "ies": "UFG",
                    "valor_total": 1000.0,
                    "vigencia": {"inicio": "2026-01-01", "fim": "2026-12-31"},
                    "prazo_prestacao_contas": "2027-03-01",
                },
                headers=self.headers,
            )
            self.assertEqual(res_rep.status_code, 200, res_rep.text)
            repasse_doc_id = res_rep.json()["dados"]["repasse_id"]
            repasse_uuid = uuid.uuid5(
                uuid.NAMESPACE_DNS, f"{self.rede_id}:repasses:{repasse_doc_id}"
            )

            # Despesa 1: 600.0 <= 1000.0 -> deve gravar com repasse_id
            res_d1 = self.client.post(
                "/api/functions/registrarDespesa",
                json={
                    "rede": self.rede_id,
                    "orcamento_id": orc_id,
                    "repasse_id": repasse_doc_id,
                    "exercicio": 2026,
                    "fonte": "capes",
                    "valor": 600.0,
                    "data_despesa": "2026-05-10",
                    "tipo_despesa": "custeio",
                    "forma_pagamento": "compra_credito",
                    "numero_comprovante": comp_1,
                    "comprovante_despesa": {"arquivo": "comprovante-teste-1.pdf"},
                    "favorecido": {
                        "tipo_documento": "cnpj",
                        "documento": "12345678000190",
                        "nome": "Fornecedor Teste FIN007",
                    },
                },
                headers=self.headers,
            )
            self.assertEqual(res_d1.status_code, 200, res_d1.text)
            desp_doc_ids.append(res_d1.json()["dados"]["despesa_id"])

            self.db.expire_all()
            desp_rel = (
                self.db.query(DespesaRede)
                .filter(
                    DespesaRede.rede_id == self.rede_id,
                    DespesaRede.numero_comprovante == comp_1,
                )
                .first()
            )
            self.assertIsNotNone(desp_rel)
            self.assertEqual(desp_rel.repasse_id, repasse_uuid)

            # Despesa 2: 600.0 + 500.0 = 1100.0 > 1000.0 -> deve retornar HTTP 400 (FIN-007)
            res_d2 = self.client.post(
                "/api/functions/registrarDespesa",
                json={
                    "rede": self.rede_id,
                    "orcamento_id": orc_id,
                    "repasse_id": repasse_doc_id,
                    "exercicio": 2026,
                    "fonte": "capes",
                    "valor": 500.0,
                    "data_despesa": "2026-05-11",
                    "tipo_despesa": "custeio",
                    "forma_pagamento": "compra_credito",
                    "numero_comprovante": comp_2,
                    "comprovante_despesa": {"arquivo": "comprovante-teste-2.pdf"},
                    "favorecido": {
                        "tipo_documento": "cnpj",
                        "documento": "12345678000190",
                        "nome": "Fornecedor Teste FIN007",
                    },
                },
                headers=self.headers,
            )
            self.assertEqual(res_d2.status_code, 400, res_d2.text)
            self.assertIn("FIN-007", res_d2.text)
        finally:
            self.db.query(DespesaRede).filter(
                DespesaRede.rede_id == self.rede_id,
                DespesaRede.numero_comprovante.in_([comp_1, comp_2]),
            ).delete(synchronize_session=False)
            if desp_doc_ids:
                for did in desp_doc_ids:
                    self.db.execute(
                        text(
                            "DELETE FROM colecoes_documentos "
                            "WHERE rede_id = :rede AND colecao = 'despesas' AND doc_id = :doc_id"
                        ),
                        {"rede": self.rede_id, "doc_id": did},
                    )
            if repasse_uuid is not None:
                self.db.query(RepasseRecurso).filter(RepasseRecurso.id == repasse_uuid).delete(
                    synchronize_session=False
                )
            if repasse_doc_id is not None:
                self.db.execute(
                    text(
                        "DELETE FROM colecoes_documentos "
                        "WHERE rede_id = :rede AND colecao = 'repasses' AND doc_id = :doc_id"
                    ),
                    {"rede": self.rede_id, "doc_id": repasse_doc_id},
                )
            if orc_id is not None:
                self.db.query(Orcamento).filter(
                    Orcamento.rede_id == self.rede_id,
                    Orcamento.id == orc_id,
                ).delete(synchronize_session=False)
            self.db.commit()
