"""Data-base dos prazos: assinatura do termo de outorga (nov/2026)."""

from datetime import date
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.services.governanca_service import (
    _obter_data_base_outorga_cg,
    calcular_datas_marcos_capes,
)


class _DbFalso:
    """Responde à consulta única do Termo de Outorga do Comitê Gestor."""

    def __init__(self, outorga):
        self.outorga = outorga
        self.sqls = []

    def execute(self, sql, params):
        self.sqls.append(str(sql))
        return SimpleNamespace(fetchone=lambda: (self.outorga,))


def test_usa_apenas_outorga_comite_gestor():
    db = _DbFalso(date(2025, 9, 1))
    assert _obter_data_base_outorga_cg(None, db=db, rede_id="gaia") == date(2025, 9, 1)
    assert len(db.sqls) == 1
    assert "outorga_comite_gestor" in db.sqls[0]
    assert "adesao_coordenadora" not in db.sqls[0]
    assert "data_envio_capes" in db.sqls[0]


def test_sem_termo_usa_configuracao():
    db = _DbFalso(None)
    cfg = SimpleNamespace(
        data_assinatura_termo_outorga="2025-10-30", periodo_inicio=None, periodo_fim=None
    )
    assert _obter_data_base_outorga_cg(cfg, db=db, rede_id="gaia") == date(2025, 10, 30)


def test_sem_termo_nem_configuracao_nao_usa_hoje():
    assert _obter_data_base_outorga_cg(None, db=_DbFalso(None), rede_id="gaia") is None
    with pytest.raises(HTTPException) as exc:
        calcular_datas_marcos_capes(None, db=_DbFalso(None), rede_id="gaia")
    assert exc.value.status_code == 422


def test_prazos_contam_da_assinatura():
    db = _DbFalso(date(2025, 10, 30))
    datas = calcular_datas_marcos_capes(None, db=db, rede_id="gaia")
    assert datas["ATA_INICIAL_60_DIAS"] == date(2025, 12, 29)
    assert datas["RELATORIO_ANO_1"] == date(2026, 10, 30)
    assert datas["AVALIACAO_INTERMEDIARIA_ANO_2"] == date(2027, 10, 30)


def test_ppg_nota_a_exige_quadrienal_validada_com_comprovante():
    import uuid

    from app.schemas.planejamento import TemaPpgCreate

    base = {"tema_nome": "T", "ies": "UFG", "codigo_ppg": "1", "nome_ppg": "P", "nota": "A"}
    assert TemaPpgCreate(**base).elegivel_fomento is False
    with pytest.raises(ValueError):
        TemaPpgCreate(**base, elegivel_fomento=True)
    with pytest.raises(ValueError):
        TemaPpgCreate(**base, status_validacao_quadrienal="validado")
    ok = TemaPpgCreate(
        **base, status_validacao_quadrienal="validado", comprovante_quadrienal_id=uuid.uuid4()
    )
    assert ok.elegivel_fomento is True
