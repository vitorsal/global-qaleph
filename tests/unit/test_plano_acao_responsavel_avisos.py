# -*- coding: utf-8 -*-
"""
test_plano_acao_responsavel_avisos.py — Testes para o campo opcional de responsável
na Ação do Plano de Ação e disparo de avisos (atribuição, lembrete manual e prazos).
"""

import json
import uuid
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import text

from app.core.database import SessionLocal
from app.core.security import criar_jwt
from app.main import app
from app.models import (
    MarcoGovernanca,
    MembroRede,
    Notificacao,
    PainelConfig,
    PlanoAcao,
    Rede,
    Tema,
)
from app.schemas.planejamento import PlanoAcaoCreate, PlanoAcaoUpdate
from app.services.hooks.hooks_init import registrar_hooks
from app.tasks.monitoring.monitoramento_prazos import verificar_prazos_relatorios


client = TestClient(app)
registrar_hooks()


def _headers(
    *,
    rede: str,
    email: str = "coord.tema@ufg.br",
    nome: str = "Coord Teste",
    papel: str = "coord_tema",
    plataforma: bool = True,
    dev_papel_simulado: str | None = None,
) -> dict[str, str]:
    claims = {
        "sub": email,
        "email": email,
        "nome": nome,
        "rede": rede,
        "papel": papel,
        "plataforma": plataforma,
        "plataforma_real": True,
    }
    if dev_papel_simulado:
        claims["dev_papel_simulado"] = dev_papel_simulado
    return {"Authorization": f"Bearer {criar_jwt(claims)}"}


def _garantir_rede_e_tema(db, rede_id: str) -> Tema:
    if not db.query(Rede).filter(Rede.id == rede_id).first():
        db.add(Rede(id=rede_id, nome=f"Rede {rede_id}", ativa=True))
        db.commit()
    if not db.query(PainelConfig).filter(PainelConfig.rede_id == rede_id).first():
        db.add(PainelConfig(rede_id=rede_id, rede_nome=f"Rede {rede_id}"))
        db.commit()
    tema = Tema(id=uuid.uuid4(), rede_id=rede_id, nome=f"Tema {uuid.uuid4().hex[:6]}", numero=1)
    db.add(tema)
    db.commit()
    db.refresh(tema)
    return tema


def _limpar_rede(db, rede_id: str) -> None:
    db.rollback()
    for tbl in (
        "auditoria_mutacao",
        "auditoria_acesso_dados",
        "notificacoes",
        "membros_rede",
        "dimensao_indicador",
        "plano_acao",
        "marcos_governanca",
        "tema",
        "painel_config",
    ):
        db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede_id})
    db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
    db.commit()


def test_schemas_responsavel_email_opcional_e_validacao():
    sem_resp = PlanoAcaoCreate(tema_nome="Tema 1", titulo="Ação sem responsável")
    assert sem_resp.responsavel is None
    assert sem_resp.responsavel_email is None

    com_email = PlanoAcaoCreate(
        tema_nome="Tema 1",
        titulo="Ação com responsável",
        responsavel="  Profa. Ana  ",
        responsavel_email="  ANA.Silva@UFG.BR ",
    )
    assert com_email.responsavel == "Profa. Ana"
    assert com_email.responsavel_email == "ana.silva@ufg.br"

    vazio_upd = PlanoAcaoUpdate(responsavel="   ", responsavel_email="")
    assert vazio_upd.responsavel is None
    assert vazio_upd.responsavel_email is None

    with pytest.raises(ValidationError):
        PlanoAcaoCreate(
            tema_nome="Tema 1",
            titulo="Email inválido",
            responsavel_email="nao-eh-email",
        )

    with pytest.raises(ValidationError):
        PlanoAcaoUpdate(responsavel_email="invalido@")


def test_criar_e_atualizar_acao_dispara_aviso_quando_responsavel_email_informado():
    rede = f"r_resp_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        tema = _garantir_rede_e_tema(db, rede)
        membro = MembroRede(
            rede_id=rede,
            email="maria.resp@ufg.br",
            nome="Profa. Maria Responsável",
            papel="responsavel_plano_acao",
            ativo=True,
        )
        db.add(membro)
        db.commit()

        hdr = _headers(rede=rede, papel="comite_gestor", plataforma=True)

        # 1. Criação SEM responsável -> funciona normalmente e não cria notificação
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            r_sem = client.post(
                f"/api/planejamento/{rede}/planos",
                headers=hdr,
                json={"tema_id": str(tema.id), "titulo": "Ação Opcional Sem Responsável"},
            )
            assert r_sem.status_code == 201, r_sem.text
            d_sem = r_sem.json()
            assert d_sem["responsavel"] is None
            assert d_sem["responsavel_email"] is None
            assert mock_mail.call_count == 0

        # 2. Criação COM responsavel_email (sem nome) -> preenche nome do membro e avisa
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            r_com = client.post(
                f"/api/planejamento/{rede}/planos",
                headers=hdr,
                json={
                    "tema_id": str(tema.id),
                    "titulo": "Ação Com Responsável",
                    "responsavel_email": "MARIA.RESP@UFG.BR",
                    "prazo": "2027-06-30",
                },
            )
            assert r_com.status_code == 201, r_com.text
            d_com = r_com.json()
            assert d_com["responsavel"] == "Profa. Maria Responsável"
            assert d_com["responsavel_email"] == "maria.resp@ufg.br"
            assert mock_mail.call_count == 1
            assert mock_mail.call_args[0][0] == "maria.resp@ufg.br"
            assert "Ação Com Responsável" in mock_mail.call_args[0][1]

        notifs = (
            db.query(Notificacao)
            .filter(Notificacao.rede_id == rede, Notificacao.destinatario == "maria.resp@ufg.br")
            .all()
        )
        assert len(notifs) == 1
        assert notifs[0].tipo == "acao_responsavel_atribuido"

        # 3. Atualização mantendo mesmo e-mail não reenvia aviso de atribuição
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            r_upd = client.put(
                f"/api/planejamento/{rede}/planos/{d_com['id']}",
                headers=hdr,
                json={"progresso": 40},
            )
            assert r_upd.status_code == 200, r_upd.text
            assert mock_mail.call_count == 0

        # 4. Alteração para outro responsável envia aviso ao novo e-mail
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            r_troca = client.put(
                f"/api/planejamento/{rede}/planos/{d_com['id']}",
                headers=hdr,
                json={"responsavel": "Prof. João", "responsavel_email": "joao.novo@ufg.br"},
            )
            assert r_troca.status_code == 200, r_troca.text
            assert r_troca.json()["responsavel_email"] == "joao.novo@ufg.br"
            assert mock_mail.call_count == 1
            assert mock_mail.call_args[0][0] == "joao.novo@ufg.br"

        # 5. Rota manual de aviso ao responsável
        with patch("app.services.notificacao_service.send_email", return_value=True) as mock_mail:
            r_aviso = client.post(
                f"/api/planejamento/{rede}/planos/{d_com['id']}/avisar-responsavel",
                headers=hdr,
                json={"mensagem": "Favor atualizar as metas antes da reunião."},
            )
            assert r_aviso.status_code == 200, r_aviso.text
            assert r_aviso.json()["ok"] is True
            assert r_aviso.json()["responsavel_email"] == "joao.novo@ufg.br"
            assert mock_mail.call_count == 1
            assert "Favor atualizar as metas" in mock_mail.call_args[0][2]

        # 6. Rota manual em ação sem responsavel_email retorna 422
        r_sem_aviso = client.post(
            f"/api/planejamento/{rede}/planos/{d_sem['id']}/avisar-responsavel",
            headers=hdr,
            json={},
        )
        assert r_sem_aviso.status_code == 422
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_rbac_responsavel_plano_acao_reconhece_responsavel_email():
    rede = f"r_rbac_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        tema = _garantir_rede_e_tema(db, rede)
        acao_email = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome=tema.nome,
            titulo="Ação por Email",
            responsavel="Dra. Maria",
            responsavel_email="maria.acao@ufg.br",
            progresso=15,
        )
        acao_alheia = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome=tema.nome,
            titulo="Ação Alheia",
            responsavel="Outro",
            responsavel_email="outro@ufg.br",
            progresso=10,
        )
        db.add_all([acao_email, acao_alheia])
        db.commit()

        hdr_resp = _headers(
            rede=rede,
            email="maria.acao@ufg.br",
            nome="Nome Diferente",
            papel="responsavel_plano_acao",
            plataforma=False,
            dev_papel_simulado="responsavel_plano_acao",
        )

        r_ok = client.put(
            f"/api/planejamento/{rede}/planos/{acao_email.id}",
            headers=hdr_resp,
            json={"progresso": 65},
        )
        assert r_ok.status_code == 200, r_ok.text
        assert r_ok.json()["progresso"] == 65

        r_neg = client.put(
            f"/api/planejamento/{rede}/planos/{acao_alheia.id}",
            headers=hdr_resp,
            json={"progresso": 80},
        )
        assert r_neg.status_code == 403
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_monitoramento_prazos_notifica_responsavel_da_acao():
    rede = f"r_mon_{uuid.uuid4().hex[:8]}"
    db = SessionLocal()
    try:
        tema = _garantir_rede_e_tema(db, rede)
        hoje = date(2026, 11, 1)

        # Ação vencendo em 15 dias com e-mail -> deve gerar alerta e notificação
        ac_15 = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome=tema.nome,
            titulo="Ação Janela 15d",
            responsavel="Prof. Carlos",
            responsavel_email="carlos@ufg.br",
            status="em_execucao",
            progresso=50,
            prazo=hoje + timedelta(days=15),
        )
        # Ação já concluída na janela -> não deve gerar alerta
        ac_conc = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome=tema.nome,
            titulo="Ação Concluída",
            responsavel="Prof. Carlos",
            responsavel_email="carlos@ufg.br",
            status="concluido",
            progresso=100,
            prazo=hoje + timedelta(days=7),
        )
        # Ação sem e-mail -> não deve gerar alerta individual
        ac_sem_email = PlanoAcao(
            id=uuid.uuid4(),
            rede_id=rede,
            tema_id=tema.id,
            tema_nome=tema.nome,
            titulo="Ação Sem Email",
            responsavel="Sem Email",
            status="em_execucao",
            progresso=20,
            prazo=hoje + timedelta(days=7),
        )
        # Marco de avaliação intermediária em 15 dias -> consolida ações incompletas com e-mail
        marco = MarcoGovernanca(
            id=uuid.uuid4(),
            rede_id=rede,
            tipo_marco="AVALIACAO_INTERMEDIARIA_ANO_2",
            data_limite_capes=hoje + timedelta(days=15),
            status_entrega="PENDENTE",
        )
        db.add_all([ac_15, ac_conc, ac_sem_email, marco])
        db.commit()

        with patch(
            "app.tasks.monitoring.monitoramento_prazos.send_email_async",
            new=AsyncMock(return_value=True),
        ) as mock_async_mail:
            alertas = verificar_prazos_relatorios(
                db=db,
                hoje=hoje,
                dry_run=False,
                rede_id_filtro=rede,
            )

        categorias = [a.get("categoria") for a in alertas]
        assert "ACAO_PLANO_PRAZO" in categorias
        assert "ACAO_PLANO_MARCO_CHECKPOINT" in categorias

        alertas_acao = [a for a in alertas if a.get("categoria") == "ACAO_PLANO_PRAZO"]
        assert len(alertas_acao) == 1
        assert alertas_acao[0]["destinatarios"] == ["carlos@ufg.br"]
        assert "Ação Janela 15d" in alertas_acao[0]["nome_peca"]
        assert mock_async_mail.await_count >= 2

        notifs = (
            db.query(Notificacao)
            .filter(Notificacao.rede_id == rede, Notificacao.destinatario == "carlos@ufg.br")
            .all()
        )
        tipos_notif = {n.tipo for n in notifs}
        assert {"acao_prazo_aviso", "acao_marco_checkpoint"} <= tipos_notif
    finally:
        _limpar_rede(db, rede)
        db.close()


def test_frontend_campos_planos_e_rota_cadastro():
    raiz = Path(__file__).resolve().parents[2]
    arq_campos = raiz / "public" / "assets" / "js" / "dados" / "campos" / "acao-do-plano-de-acao.js"
    bundle = raiz / "public" / "assets" / "js" / "dados" / "cadastro-campos.js"
    nginx_conf = raiz / "docker" / "nginx.conf"

    if arq_campos.exists():
        txt = arq_campos.read_text(encoding="utf-8")
        obj = json.loads(txt[txt.index("{") : txt.rindex("}") + 1])
        campos = {c["nome"]: c for c in obj["variantes"][""]}
        assert "responsavel" in campos
        assert not campos["responsavel"].get("somenteEdicao")
        assert "responsavel_email" in campos
        assert not campos["responsavel_email"].get("obrigatorio")

    if bundle.exists():
        btxt = bundle.read_text(encoding="utf-8")
        assert '"responsavel_email"' in btxt

    if nginx_conf.exists():
        ntxt = nginx_conf.read_text(encoding="utf-8")
        assert "location = /cadastro.html" in ntxt
