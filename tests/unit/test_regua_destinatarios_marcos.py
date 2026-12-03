"""Destinatários da régua 4.4: prestação de contas de repasses e relatório final de projeto."""

import uuid
from types import SimpleNamespace
from unittest.mock import MagicMock

from app.core.regua_catalogo import REGUA
from app.tasks.monitoring.monitoramento_prazos import _escopo_notificacao_marco
from app.tasks.monitoring.regua_alertas import _extras_pro_reitor_da_ies


def test_prestacao_repasses_notifica_comite_gestor_e_administrativo():
    papeis = REGUA["PRESTACAO_CONTAS_REPASSES"].papeis
    assert "comite_gestor" in papeis
    assert "comite_administrativo" in papeis


def test_extras_pro_reitor_sem_ies_nao_consulta_banco():
    db = MagicMock()
    assert _extras_pro_reitor_da_ies(db, "gaia", None) == []
    db.query.assert_not_called()


def test_extras_pro_reitor_devolve_email_do_membro():
    db = MagicMock()
    db.query.return_value.filter.return_value.all.return_value = [
        SimpleNamespace(email="pro@ies.edu.br"),
        SimpleNamespace(email=None),
    ]
    assert _extras_pro_reitor_da_ies(db, "gaia", "UFG") == [
        {"email": "pro@ies.edu.br", "uid": "pro@ies.edu.br"}
    ]


def test_escopo_marco_sem_projeto_so_leva_tema():
    tema = uuid.uuid4()
    marco = SimpleNamespace(projeto_id=None, tema_id=tema, rede_id="gaia")
    assert _escopo_notificacao_marco(MagicMock(), marco) == {"tema_id": str(tema)}


def test_escopo_marco_projeto_inclui_coordenador_e_tema_do_projeto():
    tema = uuid.uuid4()
    marco = SimpleNamespace(projeto_id="P1", tema_id=None, rede_id="gaia")
    projeto = SimpleNamespace(tema_id=tema, coordenador_beneficiario_id=uuid.uuid4())
    ben = SimpleNamespace(email="coord@ies.edu.br")
    db = MagicMock()
    db.query.return_value.filter.return_value.first.side_effect = [projeto, ben]
    r = _escopo_notificacao_marco(db, marco)
    assert r["projeto_id"] == "P1"
    assert r["tema_id"] == str(tema)
    assert r["extras"] == [{"email": "coord@ies.edu.br", "uid": "coord@ies.edu.br"}]


def test_escopo_marco_projeto_sem_coordenador_nao_tem_extras():
    tema = uuid.uuid4()
    marco = SimpleNamespace(projeto_id="P1", tema_id=None, rede_id="gaia")
    projeto = SimpleNamespace(tema_id=tema, coordenador_beneficiario_id=None)
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = projeto
    assert _escopo_notificacao_marco(db, marco)["extras"] == []
