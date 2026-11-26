# -*- coding: utf-8 -*-
"""
test_reunioes_checkpoints_avisos.py — Testes para checkpoints em `reunioes`,
múltiplos anexos (`reuniao_anexos`), RBAC de Coordenação de Tema e avisos
para Comitê Gestor e Coordenação de Tema sobre reuniões e falta de comprovantes.
"""

import io
import uuid
from datetime import date, timedelta
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    Arquivo,
    ComiteRede,
    MembroComite,
    MembroRede,
    Notificacao,
    PainelConfig,
    Rede,
    ReuniaoAnexo,
    ReuniaoRede,
    Tema,
)
from app.schemas.colecoes_onda0 import ReuniaoPayload
from app.services.hooks.hooks_init import registrar_hooks
from app.tasks.cron.dados_rede import _notificar_comprovantes_reunioes
from app.tasks.monitoring.monitoramento_prazos import verificar_prazos_relatorios


client = TestClient(app)
registrar_hooks()


def _headers(
    *,
    rede: str,
    email: str = "gestor@ufg.br",
    nome: str = "Gestor Teste",
    papel: str = "comite_gestor",
    plataforma: bool = False,
    dev_papel_simulado: str | None = None,
) -> dict[str, str]:
    claims = {
        "sub": email,
        "email": email,
        "nome": nome,
        "rede": rede,
        "papel": papel,
        "plataforma": plataforma,
    }
    if dev_papel_simulado:
        claims["dev_papel_simulado"] = dev_papel_simulado
        claims["plataforma_real"] = True
    return {"Authorization": f"Bearer {criar_jwt(claims)}"}


def _preparar_rede(db, rede_id: str) -> tuple[Tema, Tema]:
    if not db.query(Rede).filter(Rede.id == rede_id).first():
        db.add(Rede(id=rede_id, nome=f"Rede {rede_id}", ativa=True))
        db.commit()
    if not db.query(PainelConfig).filter(PainelConfig.rede_id == rede_id).first():
        db.add(PainelConfig(rede_id=rede_id, rede_nome=f"Rede {rede_id}"))
        db.commit()
    t1 = Tema(id=uuid.uuid4(), rede_id=rede_id, nome="Biodiversidade", numero=1)
    t2 = Tema(id=uuid.uuid4(), rede_id=rede_id, nome="Saúde Única", numero=2)
    db.add_all([t1, t2])
    db.commit()
    db.refresh(t1)
    db.refresh(t2)
    return t1, t2


def _criar_arquivo(
    db, rede_id: str, nome: str = "ata.pdf", mime: str = "application/pdf"
) -> Arquivo:
    arq = Arquivo(
        id=uuid.uuid4(),
        nome_original=nome,
        caminho_relativo=f"{uuid.uuid4()}.pdf",
        mime_type=mime,
        tamanho_bytes=1024,
        rede_id=rede_id,
    )
    db.add(arq)
    db.commit()
    db.refresh(arq)
    return arq


def _limpar_rede(db, rede_id: str) -> None:
    db.rollback()
    comite_ids = [c.id for c in db.query(ComiteRede).filter(ComiteRede.rede_id == rede_id).all()]
    if comite_ids:
        db.query(MembroComite).filter(MembroComite.comite_id.in_(comite_ids)).delete(
            synchronize_session=False
        )
    for tbl in (
        "auditoria_mutacao",
        "auditoria_acesso_dados",
        "notificacoes",
        "reuniao_anexos",
        "reunioes",
        "marcos_governanca",
        "membros_rede",
        "comites",
        "arquivos",
        "tema",
        "painel_config",
    ):
        db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
    db.commit()


def test_schema_reuniao_checkpoint_e_anexos():
    arq1 = uuid.uuid4()
    arq2 = uuid.uuid4()
    payload = ReuniaoPayload(
        tipo_reuniao="checkpoint_trimestral_tema",
        periodo_referencia=" 2026-t3 ",
        data="2026-09-30",
        primeira_reuniao=True,
        url_gravacao="https://meet.google.com/abc-defg-hij",
        anexos=[
            {"arquivo_id": str(arq1), "tipo_anexo": "ata_assinada", "descricao": "Ata assinada"},
            str(arq2),
        ],
    )
    assert payload.instancia == "coordenacao_tema"
    assert payload.periodo_referencia == "2026-T3"
    assert payload.primeira_reuniao is False
    assert payload.url_gravacao == "https://meet.google.com/abc-defg-hij"
    assert len(payload.anexos) == 2
    assert payload.anexos[0].arquivo_id == arq1
    assert payload.anexos[0].tipo_anexo == "ata_assinada"
    assert payload.anexos[1].arquivo_id == arq2
    assert payload.anexos[1].tipo_anexo == "outro"

    with pytest.raises(ValidationError):
        ReuniaoPayload(url_gravacao="ftp://invalido.com/video")


def test_upload_reunioes_aceita_slides_e_pdf(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    rede = f"r_upl_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        _preparar_rede(db, rede)
        db.add(
            MembroRede(
                rede_id=rede,
                email="gestor.upl@ufg.br",
                nome="Gestor",
                papel="comite_gestor",
                ativo=True,
            )
        )
        db.commit()
        hdr = _headers(rede=rede, email="gestor.upl@ufg.br", papel="comite_gestor")
        res = client.post(
            "/api/upload",
            headers=hdr,
            files={
                "file": (
                    "slides_checkpoint.pptx",
                    io.BytesIO(b"PK\x03\x04conteudo-pptx"),
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                )
            },
            data={"rede": rede, "categoria": "reunioes"},
        )
        assert res.status_code in (200, 201), res.text
        assert res.json()["caminho_relativo"].endswith(".pptx")
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_crud_reuniao_multiplos_anexos_e_rbac_coord_tema():
    rede = f"r_reu_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        t1, t2 = _preparar_rede(db, rede)
        db.add_all(
            [
                MembroRede(
                    rede_id=rede,
                    email="cg@ufg.br",
                    nome="Membro CG",
                    papel="comite_gestor",
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord1@ufg.br",
                    nome="Coord Tema 1",
                    papel="coord_tema",
                    tema_id=t1.id,
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord2@ufg.br",
                    nome="Coord Tema 2",
                    papel="coord_tema",
                    tema_id=t2.id,
                    ativo=True,
                ),
            ]
        )
        db.commit()

        arq_ata = _criar_arquivo(db, rede, "ata_t1.pdf")
        arq_slides = _criar_arquivo(
            db,
            rede,
            "apresentacao.pptx",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        )

        hdr_coord1 = _headers(rede=rede, email="coord1@ufg.br", papel="coord_tema")
        hdr_cg = _headers(rede=rede, email="cg@ufg.br", papel="comite_gestor")

        # 1. Coordenação de Tema cria checkpoint trimestral do próprio tema com múltiplos anexos
        with patch("app.services.notificacao_service.send_email", return_value=True):
            res_ok = client.post(
                f"/api/{rede}/reunioes",
                headers=hdr_coord1,
                json={
                    "tipo_reuniao": "checkpoint_trimestral_tema",
                    "periodo_referencia": "2026-T3",
                    "data": date.today().isoformat(),
                    "pauta": "Acompanhamento de metas do Tema 1",
                    "deliberacoes": "Priorizar missões do 4º trimestre",
                    "url_gravacao": "https://meet.google.com/tema1-t3",
                    "anexos": [
                        {"arquivo_id": str(arq_ata.id), "tipo_anexo": "ata_assinada"},
                        {"arquivo_id": str(arq_slides.id), "tipo_anexo": "apresentacao"},
                    ],
                },
            )
        assert res_ok.status_code == 201, res_ok.text
        criado = res_ok.json()
        assert criado["instancia"] == "coordenacao_tema"
        assert criado["tema_id"] == str(t1.id)
        assert criado["arquivo_id"] == str(arq_ata.id)
        assert criado["total_anexos"] == 2
        assert criado["tem_comprovantes"] is True
        assert {a["tipo_anexo"] for a in criado["anexos"]} == {"ata_assinada", "apresentacao"}

        # 2. Coordenação de Tema NÃO pode criar reunião do Comitê Gestor nem de outro Tema
        res_neg_inst = client.post(
            f"/api/{rede}/reunioes",
            headers=hdr_coord1,
            json={"instancia": "comite_gestor", "data": date.today().isoformat()},
        )
        assert res_neg_inst.status_code == 403

        res_neg_tema = client.post(
            f"/api/{rede}/reunioes",
            headers=hdr_coord1,
            json={
                "tipo_reuniao": "checkpoint_trimestral_tema",
                "tema_id": str(t2.id),
                "data": date.today().isoformat(),
            },
        )
        assert res_neg_tema.status_code == 403

        # 3. Comitê Gestor cria reunião de CG; Coord1 NÃO pode editar reunião de CG
        with patch("app.services.notificacao_service.send_email", return_value=True):
            res_cg = client.post(
                f"/api/{rede}/reunioes",
                headers=hdr_cg,
                json={
                    "tipo_reuniao": "checkpoint_semestral",
                    "periodo_referencia": "2026-S1",
                    "instancia": "comite_gestor",
                    "data": date.today().isoformat(),
                },
            )
        assert res_cg.status_code == 201, res_cg.text
        id_cg = res_cg.json()["id"]

        res_edit_neg = client.put(
            f"/api/{rede}/reunioes/{id_cg}",
            headers=hdr_coord1,
            json={"pauta": "Tentativa indevida"},
        )
        assert res_edit_neg.status_code == 403

        # Listagem devolve anexos enriquecidos
        res_list = client.get(f"/api/{rede}/reunioes", headers=hdr_cg)
        assert res_list.status_code == 200
        assert len(res_list.json()) == 2
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_hooks_reuniao_avisam_cg_e_coord_tema_e_pendencia_comprovantes():
    rede = f"r_hk_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        t1, t2 = _preparar_rede(db, rede)
        db.add_all(
            [
                MembroRede(
                    rede_id=rede,
                    email="cg.aviso@ufg.br",
                    nome="Presidente CG",
                    papel="comite_gestor",
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord1.aviso@ufg.br",
                    nome="Coord Tema 1",
                    papel="coord_tema",
                    tema_id=t1.id,
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord2.aviso@ufg.br",
                    nome="Coord Tema 2",
                    papel="coord_tema",
                    tema_id=t2.id,
                    ativo=True,
                ),
            ]
        )
        db.commit()

        hdr_cg = _headers(rede=rede, email="cg.aviso@ufg.br", papel="comite_gestor")
        ontem = (date.today() - timedelta(days=1)).isoformat()

        # 1. Checkpoint de Tema ontem sem comprovantes -> avisa CG e Coord Tema 1 (não Tema 2)
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            res = client.post(
                f"/api/{rede}/reunioes",
                headers=hdr_cg,
                json={
                    "tipo_reuniao": "checkpoint_trimestral_tema",
                    "periodo_referencia": "2026-T2",
                    "instancia": "coordenacao_tema",
                    "tema_id": str(t1.id),
                    "data": ontem,
                    "pauta": "Revisão de indicadores do Tema 1",
                },
            )
        assert res.status_code == 201, res.text
        reuniao_id = res.json()["id"]
        destinos_email = {call[0][0] for call in mock_mail.call_args_list}
        assert destinos_email == {"cg.aviso@ufg.br", "coord1.aviso@ufg.br"}

        notifs_c1 = (
            db.query(Notificacao)
            .filter(Notificacao.rede_id == rede, Notificacao.destinatario == "coord1.aviso@ufg.br")
            .all()
        )
        assert len(notifs_c1) == 1
        assert "Falta enviar os comprovantes" in notifs_c1[0].mensagem

        # 2. Envio posterior de comprovante notifica envio concluído
        arq = _criar_arquivo(db, rede, "ata_t2.pdf")
        with patch("app.services.notificacao_service.send_email", return_value=True):
            res_upd = client.put(
                f"/api/{rede}/reunioes/{reuniao_id}",
                headers=hdr_cg,
                json={"arquivo_id": str(arq.id)},
            )
        assert res_upd.status_code == 200, res_upd.text
        notifs_cg = (
            db.query(Notificacao)
            .filter(Notificacao.rede_id == rede, Notificacao.destinatario == "cg.aviso@ufg.br")
            .all()
        )
        assert {n.tipo for n in notifs_cg} >= {
            "checkpoint_registrado",
            "reuniao_comprovantes_enviados",
        }
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_monitoramento_e_cron_avisam_reuniao_proxima_e_falta_de_comprovantes():
    rede = f"r_cron_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        t1, t2 = _preparar_rede(db, rede)
        hoje = date(2026, 11, 10)

        db.add_all(
            [
                MembroRede(
                    rede_id=rede,
                    email="cg.mon@ufg.br",
                    nome="Gestor Monitoramento",
                    papel="comite_gestor",
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord1.mon@ufg.br",
                    nome="Coord Tema 1",
                    papel="coord_tema",
                    tema_id=t1.id,
                    ativo=True,
                ),
                MembroRede(
                    rede_id=rede,
                    email="coord2.mon@ufg.br",
                    nome="Coord Tema 2",
                    papel="coord_tema",
                    tema_id=t2.id,
                    ativo=True,
                ),
            ]
        )

        # Reunião próxima (em 7 dias) de checkpoint semestral -> deve avisar CG + todos os coord_tema
        r_prox = ReuniaoRede(
            id=uuid.uuid4(),
            rede_id=rede,
            instancia="comite_gestor",
            tipo_reuniao="checkpoint_semestral",
            periodo_referencia="2026-S2",
            data=hoje + timedelta(days=7),
            pauta="Checkpoint semestral da Rede",
        )
        # Reunião passada há 3 dias SEM comprovante do Tema 1 -> deve cobrar CG + coord1 (não coord2)
        r_sem_comp = ReuniaoRede(
            id=uuid.uuid4(),
            rede_id=rede,
            instancia="coordenacao_tema",
            tipo_reuniao="checkpoint_trimestral_tema",
            periodo_referencia="2026-T3",
            tema_id=t1.id,
            data=hoje - timedelta(days=3),
            pauta="Checkpoint Q3 Tema 1",
        )
        # Reunião passada há 3 dias COM anexo -> NÃO deve cobrar comprovante
        arq_ok = _criar_arquivo(db, rede, "lista_presenca.pdf")
        r_com_anexo = ReuniaoRede(
            id=uuid.uuid4(),
            rede_id=rede,
            instancia="coordenacao_tema",
            tipo_reuniao="checkpoint_trimestral_tema",
            periodo_referencia="2026-T3",
            tema_id=t2.id,
            data=hoje - timedelta(days=3),
            pauta="Checkpoint Q3 Tema 2",
        )
        db.add_all([r_prox, r_sem_comp, r_com_anexo])
        db.flush()
        db.add(
            ReuniaoAnexo(
                id=uuid.uuid4(),
                rede_id=rede,
                reuniao_id=r_com_anexo.id,
                arquivo_id=arq_ok.id,
                tipo_anexo="lista_presenca",
            )
        )
        db.commit()

        with patch(
            "app.tasks.monitoring.monitoramento_prazos.send_email_async",
            new=AsyncMock(return_value=True),
        ):
            alertas = verificar_prazos_relatorios(
                db=db,
                hoje=hoje,
                dry_run=False,
                rede_id_filtro=rede,
            )

        prox_alertas = [a for a in alertas if a.get("categoria") == "REUNIAO_CHECKPOINT_PROXIMA"]
        sem_comp_alertas = [a for a in alertas if a.get("categoria") == "REUNIAO_SEM_COMPROVANTES"]

        assert len(prox_alertas) == 1
        assert set(prox_alertas[0]["destinatarios"]) == {
            "cg.mon@ufg.br",
            "coord1.mon@ufg.br",
            "coord2.mon@ufg.br",
        }

        assert len(sem_comp_alertas) == 1
        assert set(sem_comp_alertas[0]["destinatarios"]) == {"cg.mon@ufg.br", "coord1.mon@ufg.br"}
        assert "Falta enviar comprovantes" in sem_comp_alertas[0]["nome_peca"]

        notifs_coord1 = (
            db.query(Notificacao)
            .filter(Notificacao.rede_id == rede, Notificacao.destinatario == "coord1.mon@ufg.br")
            .all()
        )
        assert {"reuniao_proxima", "reuniao_sem_comprovantes"} <= {n.tipo for n in notifs_coord1}

        # Cron semanal dados_rede também dispara aviso de comprovantes faltantes
        with patch("app.tasks.cron.dados_rede.notificar") as mock_notificar:
            _notificar_comprovantes_reunioes(db, rede, "DEMO", hoje=hoje)
        assert mock_notificar.call_count == 1
        alvo_arg, msg_arg = mock_notificar.call_args[0][1], mock_notificar.call_args[0][2]
        assert set(alvo_arg.papeis) == {"comite_gestor", "coord_tema"}
        assert alvo_arg.tema_id == str(t1.id)
        assert msg_arg.tipo == "reuniao_sem_comprovantes"
    finally:
        _limpar_rede(db, rede)
        db.close()
