"""Testes unitários da Onda 6 (validação normativa externa: F-02, F-12 / Portaria 33/2023 e F-10)."""

from datetime import date

import pytest
from sqlalchemy import text

from app.db.session import SessionLocal
from app.models import CatalogoValorBeneficio
from app.schemas.mobilidade import calcular_total_concessao_anexos_vi_vii
from app.services import mobilidade_service, orcamento_service


def test_62_f02_equacao_item_14_3_validada_contra_pdf_edital():
    """Onda 6.2 (F-02): y_k(x) = 10^5 * min(x, 200) + 10^6 * k (PDF Edital 13/2025 pág. 9)."""
    res_abaixo = orcamento_service.calcular_teto_por_porte(x=120, k=6)
    assert res_abaixo["porte_agregado_limitado"] == 120
    assert res_abaixo["teto_anual"] == pytest.approx(18_000_000.0)
    assert res_abaixo["teto_total_4_anos"] == pytest.approx(72_000_000.0)

    res_teto = orcamento_service.calcular_teto_por_porte(x=245, k=6)
    assert res_teto["porte_agregado_limitado"] == 200
    assert res_teto["teto_anual"] == pytest.approx(26_000_000.0)
    assert res_teto["teto_total_4_anos"] == pytest.approx(104_000_000.0)


def test_63_f12_portaria_33_2023_e_batimento_anexo_vii():
    """Onda 6.1/6.3 (F-12): Portaria 33/2023 ativa no catálogo e batimento exato com Anexo VII."""
    db = SessionLocal()
    try:
        # Nenhum placeholder "(A CONFIRMAR)" deve permanecer após a migração z7u8v9w0x1y2
        placeholders = db.execute(
            text(
                "SELECT COUNT(*) FROM catalogo_valor_beneficio WHERE portaria LIKE '%A CONFIRMAR%'"
            )
        ).scalar_one()
        assert placeholders == 0

        # Valores vigentes resolvidos por modalidade (Brasil)
        esperados_mensalidade = {
            "POS_DOUTORADO_BRASIL": (5200.0, "Portaria CAPES nº 33/2023", date(2023, 2, 1)),
            "DOUTORADO_SANDUICHE_BRASIL": (3100.0, "Portaria CAPES nº 33/2023", date(2023, 2, 1)),
            "PROFESSOR_VISITANTE_BRASIL": (14000.0, "Portaria CAPES nº 1/2020", date(2020, 1, 1)),
            "JOVEM_TALENTO_BRASIL": (8000.0, "Portaria CAPES nº 1/2020", date(2020, 1, 1)),
        }
        for mod, (val_esp, port_esp, vig_esp) in esperados_mensalidade.items():
            item = mobilidade_service._buscar_item_catalogo_beneficio(
                db,
                beneficio="mensalidade",
                moeda="BRL",
                modalidade=mod,
                regiao="BRASIL",
            )
            assert item is not None, f"Falta entrada ativa para {mod}"
            assert float(item.valor) == pytest.approx(val_esp)
            assert item.portaria == port_esp
            assert item.vigencia_inicio == vig_esp

        # F-10: auxílio instalação exterior em EUR e GBP
        inst_pv_sr_eur = (
            db.query(CatalogoValorBeneficio)
            .filter(
                CatalogoValorBeneficio.modalidade == "PROFESSOR_VISITANTE_SENIOR",
                CatalogoValorBeneficio.beneficio == "auxilio_instalacao",
                CatalogoValorBeneficio.moeda == "EUR",
                CatalogoValorBeneficio.ativo.is_(True),
            )
            .first()
        )
        assert inst_pv_sr_eur is not None and float(inst_pv_sr_eur.valor) == pytest.approx(2300.0)

        inst_ds_gbp = (
            db.query(CatalogoValorBeneficio)
            .filter(
                CatalogoValorBeneficio.modalidade == "DOUTORADO_SANDUICHE_EXTERIOR",
                CatalogoValorBeneficio.beneficio == "auxilio_instalacao",
                CatalogoValorBeneficio.moeda == "GBP",
                CatalogoValorBeneficio.ativo.is_(True),
            )
            .first()
        )
        assert inst_ds_gbp is not None and float(inst_ds_gbp.valor) == pytest.approx(1300.0)

        # Batimento aritmético exato contra Anexo VII (deslocamento 5.050 + instalação 2.200 = 7.250; seguro = 400)
        seguro = mobilidade_service._buscar_item_catalogo_beneficio(
            db, beneficio="seguro_saude", moeda="BRL", regiao="BRASIL", condicao_familiar="solteiro"
        )
        instalacao = mobilidade_service._buscar_item_catalogo_beneficio(
            db, beneficio="auxilio_instalacao", moeda="BRL", regiao="BRASIL"
        )
        deslocamento = mobilidade_service._buscar_item_catalogo_beneficio(
            db, beneficio="auxilio_deslocamento", moeda="BRL", regiao="AMERICA_NORTE"
        )
        assert seguro is not None and float(seguro.valor) == pytest.approx(400.0)
        assert instalacao is not None and float(instalacao.valor) == pytest.approx(2200.0)
        assert deslocamento is not None and float(deslocamento.valor) == pytest.approx(5050.0)

        casos_anexo_vii = [
            ("POS_DOUTORADO_BRASIL", 6, 40850.0),
            ("POS_DOUTORADO_BRASIL", 10, 63250.0),
            ("DOUTORADO_SANDUICHE_BRASIL", 6, 28250.0),
            ("DOUTORADO_SANDUICHE_BRASIL", 10, 42250.0),
            ("PROFESSOR_VISITANTE_BRASIL", 10, 151250.0),
            ("JOVEM_TALENTO_BRASIL", 10, 91250.0),
        ]
        for mod, meses, total_anexo_vii in casos_anexo_vii:
            mens = mobilidade_service._buscar_item_catalogo_beneficio(
                db, beneficio="mensalidade", moeda="BRL", modalidade=mod, regiao="BRASIL"
            )
            assert mens is not None
            total_calc = calcular_total_concessao_anexos_vi_vii(
                modalidade=mod,
                duracao_meses=meses,
                valor_mensalidade=float(mens.valor),
                valor_seguro_saude=float(seguro.valor),
                valor_auxilio_deslocamento=float(deslocamento.valor),
                valor_auxilio_instalacao=float(instalacao.valor),
            )
            assert total_calc == pytest.approx(total_anexo_vii)
    finally:
        db.close()
