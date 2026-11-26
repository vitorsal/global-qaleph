# -*- coding: utf-8 -*-
"""
test_coletores_ingestao_ies.py — Testes para a tabela `ingestao_institucional`,
classificação de escopo PPG (toda a IES vs. rede cadastrada) e os 5 coletores:
  - sucupira_observatorio
  - capes_dados_abertos
  - openalex_ies
  - dou_inlabs
  - periodicos_capes
"""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING
from unittest.mock import patch

from sqlalchemy import text

from app.core.database import SessionLocal
from app.models import (
    AcordoCooperacao,
    ComunicacaoPpg,
    DiagnosticoIes,
    FilaColetor,
    IngestaoInstitucional,
    PainelConfig,
    Rede,
    Tema,
    TemaPpg,
)
from app.schemas.diagnostico import DiagnosticoIesCreate
from app.schemas.planejamento import TemaPpgCreate
from app.services import diagnostico_service, planejamento_service
from app.tasks import worker
from app.tasks.coletores import (
    capes_dados_abertos,
    dou_inlabs,
    openalex_ies,
    periodicos_capes,
    ppgs_divulgacao,
    sucupira_observatorio,
)
from app.tasks.lib.ingestao import (
    carregar_ies_alvo,
    carregar_mapa_tema_ppg,
    classificar_escopo_ppg,
    upsert_ingestao,
)


if TYPE_CHECKING:
    from pathlib import Path


def _limpar_rede(rede_id: str) -> None:
    with SessionLocal() as db:
        for tbl in (
            "auditoria_mutacao",
            "fila_coletores",
            "ingestao_institucional",
            "coletor_execucoes",
            "tema_ppg",
            "comunicacao_ppgs",
            "acordos_cooperacao",
            "diagnostico_ies",
            "tema",
            "painel_config",
        ):
            db.execute(text(f"DELETE FROM {tbl} WHERE rede_id = :r"), {"r": rede_id})
        db.execute(text("DELETE FROM redes WHERE id = :r"), {"r": rede_id})
        db.commit()


def _preparar_cenario(rede_id: str, *, com_ror: bool = False) -> tuple[Tema, Tema]:
    with SessionLocal() as db:
        db.add(Rede(id=rede_id, nome=f"Rede {rede_id}", ativa=True))
        db.commit()
        db.add(PainelConfig(rede_id=rede_id, rede_nome=f"Rede {rede_id}"))
        db.commit()
        t1 = Tema(id=uuid.uuid4(), rede_id=rede_id, nome="Biodiversidade", numero=1)
        t2 = Tema(id=uuid.uuid4(), rede_id=rede_id, nome="Saúde Única", numero=2)
        db.add_all([t1, t2])
        db.flush()

        db.add(
            DiagnosticoIes(
                rede_id=rede_id,
                ies="UFG",
                nome_completo="Universidade Federal de Goiás",
                cnpj="01567601000143",
                uf="GO",
                municipio="Goiânia",
                ror_id="https://ror.org/0039d5757" if com_ror else None,
            )
        )
        # PPG da rede exclusivo de 1 tema
        db.add(
            TemaPpg(
                id=uuid.uuid4(),
                rede_id=rede_id,
                tema_id=t1.id,
                tema_nome=t1.nome,
                ies="UFG",
                codigo_ppg="52001016001P1",
                nome_ppg="PPG Ecologia e Evolução",
                nota="6",
                situacao_ppg="em_funcionamento",
            )
        )
        # PPG da rede compartilhado em 2 temas -> gera `pendente_triagem`
        for tema in (t1, t2):
            db.add(
                TemaPpg(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    tema_id=tema.id,
                    tema_nome=tema.nome,
                    ies="UFG",
                    codigo_ppg="52001016099P9",
                    nome_ppg="PPG Multitemático",
                    nota="5",
                    situacao_ppg="em_funcionamento",
                )
            )
        db.commit()
        return t1, t2


def test_classificar_e_upsert_ingestao_idempotente_e_triagem() -> None:
    rede_id = f"tst_ing_{uuid.uuid4().hex[:8]}"
    try:
        t1, _ = _preparar_cenario(rede_id)
        with SessionLocal() as db:
            mapa = carregar_mapa_tema_ppg(db, rede_id)

            assert classificar_escopo_ppg("52001016001P1", mapa) == (True, t1.id, "auto_rede")
            assert classificar_escopo_ppg("52001016099P9", mapa) == (
                True,
                None,
                "pendente_triagem",
            )
            assert classificar_escopo_ppg("52001016999P0", mapa) == (False, None, "geral_ies")
            assert classificar_escopo_ppg(None, mapa) == (False, None, "geral_ies")

            pert, st = upsert_ingestao(
                db,
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_bibliografica",
                chave_externa="ART-1",
                ano_referencia=2024,
                codigo_ppg="52001016099P9",
                titulo="Artigo Inicial",
                dados={"v": 1},
                mapa_tema_ppg=mapa,
            )
            db.commit()
            assert pert is True
            assert st == "pendente_triagem"

            # Simula coordenação promovendo manualmente o registro para t1
            reg = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="ART-1")
                .one()
            )
            reg.status_triagem = "promovido"
            reg.tema_id = t1.id
            db.commit()

            # Nova coleta atualiza payload/título sem sobrescrever decisão humana
            upsert_ingestao(
                db,
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_bibliografica",
                chave_externa="ART-1",
                ano_referencia=2025,
                codigo_ppg="52001016099P9",
                titulo="Artigo Atualizado",
                dados={"v": 2},
                mapa_tema_ppg=mapa,
            )
            db.commit()
            db.expire_all()

            registros = db.query(IngestaoInstitucional).filter_by(rede_id=rede_id).all()
            assert len(registros) == 1
            assert registros[0].status_triagem == "promovido"
            assert registros[0].tema_id == t1.id
            assert registros[0].titulo == "Artigo Atualizado"
            assert registros[0].ano_referencia == 2025
            assert registros[0].dados == {"v": 2}
    finally:
        _limpar_rede(rede_id)


def test_sucupira_observatorio_ies_ppg_producao() -> None:
    rede_id = f"tst_suc_{uuid.uuid4().hex[:8]}"

    def fake_http_json(url: str, params=None, **kwargs):
        if url.endswith("/ies"):
            return {
                "content": [
                    {
                        "idIes": 52001016,
                        "sigla": "UFG",
                        "nome": "UNIVERSIDADE FEDERAL DE GOIÁS",
                        "identificadores": {"rorid": "0039d5757"},
                    }
                ],
                "last": True,
                "totalPages": 1,
            }
        if url.endswith("/ppg"):
            return {
                "content": [
                    {
                        "codigo": "52001016001P1",
                        "siglaIes": "UFG",
                        "nome": "Ecologia e Evolução",
                        "nomeAreaAvaliacao": "Biodiversidade",
                        "conceito": "6",
                    },
                    {
                        "codigo": "52001016002P8",
                        "siglaIes": "UFG",
                        "nome": "Engenharia Elétrica",
                        "nomeAreaAvaliacao": "Engenharias IV",
                        "conceito": "5",
                    },
                ],
                "last": True,
                "totalPages": 1,
            }
        if url.endswith("/producao"):
            return {
                "content": [
                    {
                        "id": 99001,
                        "anoBase": 2024,
                        "nomeProducao": "Biodiversidade do Cerrado em Redes",
                        "nomeTipoProducao": "BIBLIOGRÁFICA",
                    }
                ],
                "last": True,
                "totalPages": 1,
            }
        return {}

    try:
        t1, _ = _preparar_cenario(rede_id, com_ror=False)
        with patch(
            "app.tasks.coletores.sucupira_observatorio.http_json", side_effect=fake_http_json
        ):
            stats = sucupira_observatorio.executar(
                rede=rede_id, incluir_producoes=True, ano_inicio=2023
            )

        assert stats["ppgs"] == 2
        assert stats["producoes"] == 1
        assert stats["erros"] == 0

        with SessionLocal() as db:
            diag = db.query(DiagnosticoIes).filter_by(rede_id=rede_id, ies="UFG").one()
            assert diag.ror_id == "https://ror.org/0039d5757"

            catalogo = db.query(ComunicacaoPpg).filter_by(rede_id=rede_id, ies="UFG").all()
            assert {c.codigo_sucupira for c in catalogo} == {"52001016001P1", "52001016002P8"}

            ing_ppg_rede = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, categoria="ppg", chave_externa="52001016001P1")
                .one()
            )
            assert ing_ppg_rede.pertence_rede is True
            assert ing_ppg_rede.tema_id == t1.id
            assert ing_ppg_rede.status_triagem == "auto_rede"

            ing_ppg_geral = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, categoria="ppg", chave_externa="52001016002P8")
                .one()
            )
            assert ing_ppg_geral.pertence_rede is False
            assert ing_ppg_geral.status_triagem == "geral_ies"
    finally:
        _limpar_rede(rede_id)


def test_capes_dados_abertos_modulos_ckan() -> None:
    rede_id = f"tst_ckan_{uuid.uuid4().hex[:8]}"

    def fake_http_json(url: str, params=None, **kwargs):
        params = params or {}
        if url.endswith("/package_show"):
            slug = params["id"]
            if "programas-da-pos" in slug:
                rid = "res-prog"
            elif "docentes" in slug:
                rid = "res-doc"
            else:
                rid = "res-dri"
            return {
                "success": True,
                "result": {"resources": [{"id": rid, "format": "CSV", "datastore_active": True}]},
            }
        if url.endswith("/datastore_search"):
            rid = params["resource_id"]
            if rid == "res-prog":
                return {
                    "success": True,
                    "result": {
                        "total": 1,
                        "records": [
                            {
                                "_id": 1,
                                "AN_BASE": "2024",
                                "SG_ENTIDADE_ENSINO": "UFG",
                                "CD_PROGRAMA_IES": "52001016001P1",
                                "NM_PROGRAMA_IES": "Ecologia e Evolução",
                                "NM_AREA_AVALIACAO": "Biodiversidade",
                                "CD_CONCEITO_PROGRAMA": "6",
                                "SG_UF_PROGRAMA": "GO",
                                "NM_MUNICIPIO_PROGRAMA_IES": "Goiânia",
                            }
                        ],
                    },
                }
            if rid == "res-doc":
                return {
                    "success": True,
                    "result": {
                        "total": 1,
                        "records": [
                            {
                                "_id": 2,
                                "AN_BASE": "2024",
                                "SG_ENTIDADE_ENSINO": "UFG",
                                "CD_PROGRAMA_IES": "52001016002P8",
                                "ID_PESSOA": "999888",
                                "NM_DOCENTE": "Pesquisador Teste",
                                "DS_CATEGORIA_DOCENTE": "VISITANTE",
                            }
                        ],
                    },
                }
            if rid == "res-dri":
                return {
                    "success": True,
                    "result": {
                        "total": 1,
                        "records": [
                            {
                                "_id": 3,
                                "ID_PROCESSO": "88881.123456/2024-01",
                                "NM_BENEFICIARIO": "Bolsista Exemplo",
                                "NM_IES_ORIGEM_PRINCIPAL_DA": "Universidade Federal de Goiás",
                                "AN_INICIO": "2024",
                                "ME_INICIO": "8",
                                "NM_PAIS_DESTINO": "ALEMANHA",
                            }
                        ],
                    },
                }
        return {"success": False}

    try:
        _preparar_cenario(rede_id)
        with patch("app.tasks.coletores.capes_dados_abertos.http_json", side_effect=fake_http_json):
            stats = capes_dados_abertos.executar(
                rede=rede_id, modulos=["programas", "docentes", "bolsas_dri"]
            )

        assert stats["lidos"] == 3
        assert stats["escritos"] == 3
        assert stats["erros"] == 0

        with SessionLocal() as db:
            rows = (
                db.query(IngestaoInstitucional).filter_by(rede_id=rede_id, fonte="capes_ckan").all()
            )
            por_cat = {r.categoria: r for r in rows}
            assert set(por_cat.keys()) == {"programas", "docentes", "bolsas_dri"}
            assert por_cat["programas"].status_triagem == "auto_rede"
            assert por_cat["docentes"].status_triagem == "geral_ies"
            assert por_cat["bolsas_dri"].status_triagem == "geral_ies"
            assert por_cat["bolsas_dri"].ano_referencia == 2024
    finally:
        _limpar_rede(rede_id)


def test_openalex_ies_resolve_id_e_resume_obras() -> None:
    rede_id = f"tst_oa_{uuid.uuid4().hex[:8]}"

    def fake_http_json(url: str, params=None, **kwargs):
        if "/institutions/ror:" in url:
            return {"id": "https://openalex.org/I68106152", "ror": "https://ror.org/0039d5757"}
        if url.endswith("/works"):
            return {
                "meta": {"next_cursor": None},
                "results": [
                    {
                        "id": "https://openalex.org/W4400123456",
                        "doi": "https://doi.org/10.1038/s41586-024-00001-x",
                        "title": "Cerrado-Europe Joint Genomics",
                        "publication_year": 2024,
                        "publication_date": "2024-05-10",
                        "type": "article",
                        "language": "en",
                        "cited_by_count": 12,
                        "countries_distinct_count": 2,
                        "primary_location": {
                            "source": {
                                "display_name": "Nature Ecology",
                                "issn_l": "2397-334X",
                                "country_code": "GB",
                            }
                        },
                        "open_access": {"is_oa": True, "oa_status": "gold"},
                        "authorships": [
                            {
                                "countries": ["BR"],
                                "institutions": [
                                    {
                                        "id": "https://openalex.org/I68106152",
                                        "display_name": "UFG",
                                        "country_code": "BR",
                                    }
                                ],
                            },
                            {
                                "countries": ["PT"],
                                "institutions": [
                                    {
                                        "id": "https://openalex.org/I76903346",
                                        "ror": "https://ror.org/04z8k9a98",
                                        "display_name": "University of Coimbra",
                                        "country_code": "PT",
                                    }
                                ],
                            },
                        ],
                        "funders": [
                            {"id": "https://openalex.org/F4320321091", "display_name": "CAPES"}
                        ],
                        "awards": [{"funder_display_name": "CAPES", "funder_award_id": "88887"}],
                        "sustainable_development_goals": [
                            {
                                "id": "https://metadata.un.org/sdg/15",
                                "display_name": "Life on land",
                                "score": 0.91,
                            }
                        ],
                        "primary_topic": {"display_name": "Cerrado Conservation"},
                    }
                ],
            }
        return {}

    try:
        _preparar_cenario(rede_id, com_ror=True)
        with patch("app.tasks.coletores.openalex_ies.http_json", side_effect=fake_http_json):
            stats = openalex_ies.executar(rede=rede_id, ano_inicio=2024, ano_fim=2025)

        assert stats["lidos"] == 1
        assert stats["escritos"] == 1
        assert stats["erros"] == 0

        with SessionLocal() as db:
            diag = db.query(DiagnosticoIes).filter_by(rede_id=rede_id, ies="UFG").one()
            assert diag.openalex_id == "I68106152"

            row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, fonte="openalex", categoria="producao")
                .one()
            )
            assert row.chave_externa == "W4400123456"
            assert row.dados["coautoria_internacional"] is True
            assert row.dados["menciona_capes_funder"] is True
            assert row.dados["paises_coautores"] == ["BR", "PT"]
            assert row.dados["parceiros_estrangeiros"][0]["pais"] == "PT"
            assert row.dados["ods"][0]["nome"] == "Life on land"
    finally:
        _limpar_rede(rede_id)


def test_dou_inlabs_secao3_e_secao2_entrada_local(tmp_path: Path) -> None:
    rede_id = f"tst_dou_{uuid.uuid4().hex[:8]}"
    xml_conteudo = """<?xml version="1.0" encoding="UTF-8"?>
<xml>
  <article id="300111222" artType="Extrato de Convênio" pubDate="20/05/2025">
    <body>
      <Identifica>EXTRATO DE ACORDO DE COOPERAÇÃO</Identifica>
      <Texto><![CDATA[
        <p>Processo nº 23070.009999/2025-10. Partícipes: Universidade Federal de Goiás (CNPJ 01.567.601/0001-43) e University of Coimbra (Portugal). Objeto: Pesquisa conjunta em biodiversidade. Vigência: 15/05/2025 a 14/05/2030. Data de Assinatura: 15/05/2025.</p>
      ]]></Texto>
    </body>
  </article>
  <article id="200333444" artType="Portaria" pubDate="21/05/2025">
    <body>
      <Identifica>PORTARIA Nº 123, DE 20 DE MAIO DE 2025</Identifica>
      <Texto><![CDATA[
        <p>O Reitor da Universidade Federal de Goiás autoriza o afastamento do país da servidora MARIA DA SILVA para estágio pós-doutoral em Lisboa, Portugal, no período de 01/06/2025 a 30/11/2025, Processo nº 23070.008888/2025-00.</p>
      ]]></Texto>
    </body>
  </article>
</xml>
"""
    xml_path = tmp_path / "dou_teste.xml"
    xml_path.write_text(xml_conteudo, encoding="utf-8")

    try:
        _preparar_cenario(rede_id)
        res = dou_inlabs.executar(rede=rede_id, entrada=xml_path, usar_ror=False)

        assert res["secao3_acordos"]["inseridos"] == 1
        assert res["secao2_afastamentos"]["afastamentos_ies"] == 1
        assert res["secao2_afastamentos"]["escritos"] == 1

        with SessionLocal() as db:
            acordos = (
                db.query(AcordoCooperacao).filter_by(rede_id=rede_id, instituicao_id="UFG").all()
            )
            assert len(acordos) == 1
            assert acordos[0].pais == "Portugal"

            afastamentos = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, fonte="dou_secao2", categoria="afastamento")
                .all()
            )
            assert len(afastamentos) == 1
            assert afastamentos[0].dados["pais_destino"] == "Portugal"
            assert afastamentos[0].dados["servidor"] == "MARIA DA SILVA"
            assert afastamentos[0].dados["data_inicio"] == "2025-06-01"
            assert afastamentos[0].dados["data_fim"] == "2025-11-30"
    finally:
        _limpar_rede(rede_id)


def test_periodicos_capes_raspa_catalogo_az() -> None:
    rede_id = f"tst_per_{uuid.uuid4().hex[:8]}"
    html_periodicos = (
        '<a href="/index.php/acervo/buscador.html?task=detalhes&amp;source=resources&amp;id=P123">'
        "Nature Ecology &amp; Evolution (ISSN 2397-334X)</a>"
    )
    html_bases = (
        '<a href="https://www.periodicos.capes.gov.br/index.php/acervo/buscador.html'
        '?task=detalhes&source=resources&id=B456">Scopus (Elsevier)</a>'
    )

    def fake_baixar(url: str) -> str:
        return html_bases if "lista-a-z-bases" in url else html_periodicos

    try:
        _preparar_cenario(rede_id)
        with patch(
            "app.tasks.coletores.periodicos_capes.baixar_html_portal", side_effect=fake_baixar
        ):
            stats = periodicos_capes.executar(rede=rede_id)

        assert stats["lidos"] == 2
        assert stats["escritos"] == 2
        assert stats["erros"] == 0

        with SessionLocal() as db:
            rows = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, fonte="periodicos_capes")
                .all()
            )
            por_cat = {r.categoria: r for r in rows}
            assert por_cat["base_capes"].chave_externa == "B456"
            assert por_cat["catalogo_periodico"].chave_externa == "P123"
            assert por_cat["catalogo_periodico"].dados["issn"] == "2397-334X"
    finally:
        _limpar_rede(rede_id)


def test_cadastrar_nova_ies_agenda_coleta_background_apenas_na_criacao() -> None:
    rede_id = f"tst_ies_{uuid.uuid4().hex[:8]}"
    try:
        _preparar_cenario(rede_id)
        with SessionLocal() as db:
            payload = DiagnosticoIesCreate(
                ies="UNESP",
                papel="associada",
                nome_completo="Universidade Estadual Paulista",
                uf="SP",
                municipio="São Paulo",
            )
            diagnostico_service.salvar_diagnostico(db, rede_id=rede_id, dados=payload)
            jobs = db.query(FilaColetor).filter_by(rede_id=rede_id).all()
            assert len(jobs) == 1
            assert jobs[0].modulo == "nova_ies"
            assert jobs[0].ies == "UNESP"
            assert jobs[0].status == "pendente"

            # Atualização/upsert da mesma IES não duplica item na fila
            diagnostico_service.salvar_diagnostico(
                db,
                rede_id=rede_id,
                dados=DiagnosticoIesCreate(ies="UNESP", papel="associada", municipio="Botucatu"),
            )
            assert db.query(FilaColetor).filter_by(rede_id=rede_id).count() == 1

            # Worker consome o job pendente da fila PostgreSQL
            with (
                patch(
                    "app.tasks.coletores.sucupira_observatorio.executar", return_value={"ppgs": 10}
                ) as mock_suc,
                patch(
                    "app.tasks.coletores.openalex_ies.executar", return_value={"escritos": 25}
                ) as mock_oa,
                patch(
                    "app.tasks.coletores.capes_dados_abertos.executar",
                    return_value={"escritos": 15},
                ) as mock_ckan,
            ):
                processado = worker.processar_proximo_job(db)

            assert processado is not None
            assert processado.status == "concluido"
            assert processado.resultado["sucupira_observatorio"] == {"ppgs": 10}
            mock_suc.assert_called_once_with(rede=rede_id, ies_filtro="UNESP")
            mock_oa.assert_called_once_with(rede=rede_id, ies_filtro="UNESP")
            mock_ckan.assert_called_once_with(rede=rede_id, ies_filtro="UNESP")
    finally:
        _limpar_rede(rede_id)


def test_ppgs_divulgacao_monitora_paginas_e_sublinks_capes_global() -> None:
    rede_id = f"tst_div_{uuid.uuid4().hex[:8]}"

    def fake_buscar(url: str, **kwargs):
        if url.rstrip("/") == "https://ecologia.ufg.br":
            return {
                "ok": True,
                "status": 200,
                "url_final": "https://ecologia.ufg.br/",
                "html": (
                    "<html><body><h1>PPG Ecologia</h1>"
                    '<a href="/noticias/edital-capes-global">Notícia Internacional</a>'
                    '<a href="/sobre">Sobre</a>'
                    "</body></html>"
                ),
            }
        if "edital-capes-global" in url:
            return {
                "ok": True,
                "status": 200,
                "url_final": "https://ecologia.ufg.br/noticias/edital-capes-global",
                "html": (
                    "<html><body><p>Aberto edital de mobilidade no programa "
                    "CAPES Global (Edital 13/2025) para doutorandos.</p></body></html>"
                ),
            }
        return {"ok": False, "status": 404, "html": "", "motivo": "HTTP 404"}

    try:
        t1, _ = _preparar_cenario(rede_id)
        with SessionLocal() as db:
            db.add(
                ComunicacaoPpg(
                    id=uuid.uuid4(),
                    rede_id=rede_id,
                    ies="UFG",
                    ppg="PPG Ecologia e Evolução",
                    codigo_sucupira="52001016001P1",
                    link_original="https://ecologia.ufg.br",
                )
            )
            db.commit()

        with patch("app.tasks.coletores.ppgs_divulgacao.web.buscar", side_effect=fake_buscar):
            stats = ppgs_divulgacao.executar(rede=rede_id)

        assert stats["lidos"] == 1
        assert stats["com_mencao"] == 1
        assert stats["escritos"] == 1
        assert stats["erros"] == 0

        with SessionLocal() as db:
            row = (
                db.query(IngestaoInstitucional)
                .filter_by(
                    rede_id=rede_id,
                    fonte="ppg_monitor",
                    categoria="divulgacao_capes_global",
                    chave_externa="52001016001P1",
                )
                .one()
            )
            assert row.pertence_rede is True
            assert row.tema_id == t1.id
            assert row.status_triagem == "auto_rede"
            assert row.dados["total_ocorrencias"] >= 1
            assert (
                "https://ecologia.ufg.br/noticias/edital-capes-global"
                in row.dados["urls_com_mencao"]
            )
    finally:
        _limpar_rede(rede_id)


def test_vincular_e_desvincular_ppg_reclassifica_ingestao_automaticamente() -> None:
    rede_id = f"tst_rec_{uuid.uuid4().hex[:8]}"
    cod_ppg = "52001016777P7"
    try:
        t1, t2 = _preparar_cenario(rede_id)
        with SessionLocal() as db:
            # Pré-carrega 2 registros da IES antes do vínculo do PPG em `tema_ppg`:
            # 1 automático (`geral_ies`) e 1 manualmente descartado (`descartado`).
            upsert_ingestao(
                db,
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_bibliografica",
                chave_externa="AUTO-1",
                ano_referencia=2024,
                codigo_ppg=cod_ppg,
                titulo="Artigo antes do vínculo",
                dados={"x": 1},
            )
            upsert_ingestao(
                db,
                rede_id=rede_id,
                ies="UFG",
                fonte="capes_ckan",
                categoria="producao_bibliografica",
                chave_externa="DESC-1",
                ano_referencia=2024,
                codigo_ppg=cod_ppg,
                titulo="Artigo descartado manualmente",
                dados={"x": 2},
            )
            db.commit()
            desc = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="DESC-1")
                .one()
            )
            desc.status_triagem = "descartado"
            db.commit()

            # 1. Vincula PPG a t1 -> automático vira `auto_rede`; descartado permanece `descartado`
            v1 = planejamento_service.vincular_ppg_tema(
                db,
                rede_id=rede_id,
                dados=TemaPpgCreate(
                    tema_id=t1.id,
                    ies="UFG",
                    codigo_ppg=cod_ppg,
                    nome_ppg="PPG Genética Aplicada",
                    nota="5",
                ),
            )
            db.expire_all()
            auto_row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="AUTO-1")
                .one()
            )
            desc_row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="DESC-1")
                .one()
            )
            assert auto_row.pertence_rede is True
            assert auto_row.tema_id == t1.id
            assert auto_row.status_triagem == "auto_rede"
            assert desc_row.status_triagem == "descartado"
            assert desc_row.pertence_rede is False

            # 2. Vincula mesmo PPG também a t2 -> vira `pendente_triagem`
            v2 = planejamento_service.vincular_ppg_tema(
                db,
                rede_id=rede_id,
                dados=TemaPpgCreate(
                    tema_id=t2.id,
                    ies="UFG",
                    codigo_ppg=cod_ppg,
                    nome_ppg="PPG Genética Aplicada",
                    nota="5",
                ),
            )
            db.expire_all()
            auto_row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="AUTO-1")
                .one()
            )
            assert auto_row.pertence_rede is True
            assert auto_row.tema_id is None
            assert auto_row.status_triagem == "pendente_triagem"

            # 3. Remove vínculo v2 -> volta a `auto_rede` em t1
            planejamento_service.desvincular_ppg_tema(db, rede_id=rede_id, vinculo_id=v2["id"])
            db.expire_all()
            auto_row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="AUTO-1")
                .one()
            )
            assert auto_row.pertence_rede is True
            assert auto_row.tema_id == t1.id
            assert auto_row.status_triagem == "auto_rede"

            # 4. Remove vínculo v1 -> volta a `geral_ies`
            planejamento_service.desvincular_ppg_tema(db, rede_id=rede_id, vinculo_id=v1["id"])
            db.expire_all()
            auto_row = (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, chave_externa="AUTO-1")
                .one()
            )
            assert auto_row.pertence_rede is False
            assert auto_row.tema_id is None
            assert auto_row.status_triagem == "geral_ies"
    finally:
        _limpar_rede(rede_id)


def test_carregar_ies_alvo_case_insensitive_e_sucupira_nao_aceita_ies_errada() -> None:
    rede_id = f"tst_case_{uuid.uuid4().hex[:8]}"
    try:
        with SessionLocal() as db:
            db.add(Rede(id=rede_id, nome="Rede Teste Case", ativa=True))
            db.commit()
            db.add(PainelConfig(rede_id=rede_id, rede_nome="Rede Teste Case"))
            db.commit()
            db.add(
                DiagnosticoIes(
                    rede_id=rede_id,
                    ies="IF Goiano",
                    nome_completo="Instituto Federal Goiano",
                    papel="associada",
                    is_coordenadora=False,
                )
            )
            db.commit()

            alvo = carregar_ies_alvo(db, rede_id, ies_filtro="IF GOIANO")
            assert len(alvo) == 1
            assert alvo[0].ies == "IF Goiano"

        def fake_http_json(url: str, params=None, **kwargs):
            if url.endswith("/ies"):
                return {
                    "content": [
                        {
                            "idIes": 2447,
                            "sigla": "UNINGÁ",
                            "nome": "CENTRO UNIVERSITÁRIO INGÁ",
                            "identificadores": {"rorid": "05pmky480"},
                        }
                    ],
                    "last": True,
                    "totalPages": 1,
                }
            if url.endswith("/ppg"):
                return {
                    "content": [
                        {
                            "codigo": "52010015101P3",
                            "siglaIes": "IFGOIANO",
                            "nome": "IRRIGAÇÃO NO CERRADO",
                            "nomeAreaAvaliacao": "CIÊNCIAS AGRÁRIAS I",
                            "conceito": "4",
                        }
                    ],
                    "last": True,
                    "totalPages": 1,
                }
            return {}

        with patch(
            "app.tasks.coletores.sucupira_observatorio.http_json", side_effect=fake_http_json
        ):
            stats = sucupira_observatorio.executar(rede=rede_id, ies_filtro="IF GOIANO")

        assert stats["erros"] == 0
        assert stats["ppgs"] == 1
        with SessionLocal() as db:
            diag = db.query(DiagnosticoIes).filter_by(rede_id=rede_id, ies="IF Goiano").one()
            assert diag.ror_id is None
            assert (
                db.query(ComunicacaoPpg)
                .filter_by(rede_id=rede_id, ies="IF Goiano", codigo_sucupira="52010015101P3")
                .count()
                == 1
            )
            assert (
                db.query(IngestaoInstitucional)
                .filter_by(rede_id=rede_id, categoria="ies_observatorio")
                .count()
                == 0
            )
    finally:
        _limpar_rede(rede_id)


def test_openalex_ies_usa_conference_paper_no_filtro() -> None:
    filtros_vistos: list[str] = []

    def fake_http_json(url: str, params=None, **kwargs):
        if url.endswith("/works") and isinstance(params, dict):
            filtros_vistos.append(str(params.get("filter") or ""))
        return {"meta": {"next_cursor": None}, "results": []}

    with patch("app.tasks.coletores.openalex_ies.http_json", side_effect=fake_http_json):
        obras = openalex_ies.coletar_obras_ies("I68106152", ano_inicio=2024, ano_fim=2026)

    assert obras == []
    assert len(filtros_vistos) == 1
    assert "conference-paper" in filtros_vistos[0]
    assert "proceedings-article" not in filtros_vistos[0]


def test_disparo_reativo_deduplicado_e_hooks_por_dado_minimo() -> None:
    from app.services.hooks.beneficiario_hooks import on_beneficiario_write
    from app.services.hooks.ppg_hooks import on_link_ppg_cadastrado
    from app.services.hooks.producao_hooks import on_producao_write
    from app.tasks.lib.ingestao import disparar_coleta_reativa

    rede_id = f"tst_reat_{uuid.uuid4().hex[:8]}"
    try:
        _preparar_cenario(rede_id)
        with SessionLocal() as db:
            # 1. Deduplicação em fila_coletores (pendentes repetidos não duplicam)
            j1 = disparar_coleta_reativa(
                db, rede_id=rede_id, modulos=("dimensoes_calcular",), commit=True
            )
            j2 = disparar_coleta_reativa(
                db, rede_id=rede_id, modulos=("dimensoes_calcular",), commit=True
            )
            assert len(j1) == 1 and len(j2) == 1
            assert j1[0].id == j2[0].id

            # 2. Hook de beneficiário com ORCID dispara beneficiarios_orcid
            with patch("app.services.hooks.beneficiario_hooks.agendar_sync_beneficiario_openalex"):
                on_beneficiario_write(
                    db,
                    rede_id,
                    str(uuid.uuid4()),
                    None,
                    {
                        "orcid_id": "0000-0001-2345-6789",
                        "has_pendencia_orcid": False,
                        "has_pendencia_lattes": True,
                    },
                )

            # 3. Hook de produção com DOI dispara coletores de produção sem precisar esperar ciclo
            with patch("app.services.hooks.producao_hooks._precisa_enriquecer", return_value=False):
                on_producao_write(
                    db,
                    rede_id,
                    str(uuid.uuid4()),
                    None,
                    {"doi": "10.1038/s41586-024-00001-x"},
                )

            # 4. Hook de PPG sem URL dispara ppgs_urls; com link dispara ppgs_traducao + ppgs_divulgacao
            on_link_ppg_cadastrado(db, rede_id, "ppg-1", None, {"ies": "UFG", "ppg": "Ecologia"})
            on_link_ppg_cadastrado(
                db,
                rede_id,
                "ppg-2",
                None,
                {"ies": "UFG", "ppg": "Saúde", "link": "https://saude.ufg.br"},
            )

            modulos = {
                row.modulo
                for row in db.query(FilaColetor).filter_by(rede_id=rede_id, status="pendente").all()
            }
            assert {
                "dimensoes_calcular",
                "beneficiarios_orcid",
                "producao_openalex",
                "producao_veiculo_openalex",
                "producao_acesso_aberto",
                "ppgs_urls",
                "ppgs_traducao",
                "ppgs_divulgacao",
            }.issubset(modulos)
    finally:
        _limpar_rede(rede_id)
