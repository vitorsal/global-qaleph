"""Data-base dos prazos: assinatura do termo de outorga (nov/2026)."""

from datetime import date
from types import SimpleNamespace

from app.services.governanca_service import (
    _obter_data_base_outorga_cg,
    calcular_datas_marcos_capes,
)


class _DbFalso:
    """Responde às duas consultas na ordem: outorga da rede, depois adesão da coordenadora."""

    def __init__(self, outorga, coordenadora):
        self.respostas = [outorga, coordenadora]
        self.sqls = []

    def execute(self, sql, params):
        self.sqls.append(str(sql))
        valor = self.respostas.pop(0)
        return SimpleNamespace(fetchone=lambda: (valor,))


def test_usa_adesao_da_coordenadora_quando_nao_ha_outorga_da_rede():
    db = _DbFalso(None, date(2025, 10, 30))
    assert _obter_data_base_outorga_cg(None, db=db, rede_id="gaia") == date(2025, 10, 30)
    assert "adesao_coordenadora" in db.sqls[1]


def test_outorga_da_rede_tem_prioridade():
    db = _DbFalso(date(2025, 9, 1), date(2025, 10, 30))
    assert _obter_data_base_outorga_cg(None, db=db, rede_id="gaia") == date(2025, 9, 1)


def test_sem_termo_usa_configuracao_e_nao_hoje():
    db = _DbFalso(None, None)
    cfg = SimpleNamespace(
        data_assinatura_termo_outorga="2025-10-30", periodo_inicio=None, periodo_fim=None
    )
    assert _obter_data_base_outorga_cg(cfg, db=db, rede_id="gaia") == date(2025, 10, 30)


def test_prazos_contam_da_assinatura():
    db = _DbFalso(None, date(2025, 10, 30))
    datas = calcular_datas_marcos_capes(None, db=db, rede_id="gaia")
    assert datas["ATA_INICIAL_60_DIAS"] == date(2025, 12, 29)
    assert datas["RELATORIO_ANO_1"] == date(2026, 10, 30)
    assert datas["AVALIACAO_INTERMEDIARIA_ANO_2"] == date(2027, 10, 30)
