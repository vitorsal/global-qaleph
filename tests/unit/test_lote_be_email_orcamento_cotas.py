"""Testes unitários do lote [BE] (tarefas 16, 17 e 20):
e-mails bilíngues inbound, Form 9.1 (remanejamento/autorização prévia) e duração/cotas.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.core.duracao_canonica import normalizar_cota
from app.schemas.orcamento import OrcamentoCreate, OrcamentoUpdate
from app.services.email_templates import build_html


# ── Tarefa 16 ────────────────────────────────────────────────────────────────
def test_build_html_bilingue_rodape_e_cta():
    pt = build_html("T", "<p>x</p>")
    en = build_html("T", "<p>x</p>", bilingue=True)
    assert "Access the system" not in pt and "Automated message" not in pt
    assert "Access the system" in en and "Automated message" in en


# ── Tarefa 17 ────────────────────────────────────────────────────────────────
def _base(**kw):
    return {"exercicio": 2026, "nivel": "comite_gestor", **kw}


def test_update_exige_autorizacao_apenas_em_manutencao_projetos():
    with pytest.raises(ValidationError):
        OrcamentoUpdate(rubrica="manutencao_projetos", permitir_remanejamento=True)
    with pytest.raises(ValidationError):
        OrcamentoUpdate(
            rubrica="bolsas", permitir_remanejamento=True, autorizacao_previa_capes_numero="1/2026"
        )
    ok = OrcamentoUpdate(
        rubrica="manutencao_projetos",
        permitir_remanejamento=True,
        autorizacao_previa_capes_numero="1/2026",
    )
    assert ok.autorizacao_previa_capes_numero == "1/2026"


def test_create_exige_autorizacao_com_remanejamento():
    with pytest.raises(ValidationError):
        OrcamentoCreate(**_base(rubrica="manutencao_projetos", permitir_remanejamento=True))


# ── Tarefa 20 ────────────────────────────────────────────────────────────────
def _cota(modalidade, meses=None, dias=None):
    return SimpleNamespace(
        modalidade=modalidade,
        duracao_meses=meses,
        duracao_dias=dias,
        duracao_dias_corridos=None,
        duracao_mensalidades=None,
    )


def test_normalizar_cota_faixas_e_passo():
    normalizar_cota(_cota("DOUTORADO_SANDUICHE_BRASIL", meses=6))
    with pytest.raises(ValueError):
        normalizar_cota(_cota("DOUTORADO_SANDUICHE_BRASIL", meses=11))
    with pytest.raises(ValueError):
        normalizar_cota(_cota("JOVEM_TALENTO", meses=6.3))
    with pytest.raises(ValueError):
        normalizar_cota(_cota("JOVEM_TALENTO", meses=13))


def test_normalizar_cota_curta_duracao_somente_dias():
    with pytest.raises(ValueError):
        normalizar_cota(_cota("CAPACITACAO_CURTA_DURACAO", meses=2))
    with pytest.raises(ValueError):
        normalizar_cota(_cota("CAPACITACAO_CURTA_DURACAO", dias=100))
    c = _cota("CAPACITACAO_CURTA_DURACAO", dias=30)
    normalizar_cota(c)
    assert c.duracao_dias_corridos == 30
