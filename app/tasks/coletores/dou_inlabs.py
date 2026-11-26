# -*- coding: utf-8 -*-
"""
dou_inlabs.py — Automação do download de pacotes XML do DOU via INLABS (`inlabs.in.gov.br`)
ou diretório/ZIP local, processando:
  1. Seção 3 (Acordos/Convênios/MoUs internacionais) via `cooperacao_dou.processar_entrada`;
  2. Seção 2 (Portarias/Despachos de Afastamento do País de servidores da IES) para
     `ingestao_institucional` (`fonte='dou_secao2'`, `categoria='afastamento'`).

Nota técnica: `inlabs.in.gov.br` possui proteção WAF para requisições automatizadas
fora de sessões autorizadas; quando o acesso direto for bloqueado ou não houver
credenciais (`INLABS_EMAIL` / `INLABS_SENHA`), utilize `--entrada` com os ZIPs/XMLs
baixados via script oficial `Imprensa-Nacional/inlabs` ou `--url-zip`.

Uso:
    python -m app.tasks.coletores.dou_inlabs --rede <id_rede> --entrada ./dados_dou --dry-run
    python -m app.tasks.coletores.dou_inlabs --rede <id_rede> --data 2026-11-25 --secoes DO2,DO3
"""

from __future__ import annotations

import argparse
import os
import re
import sys
import tempfile
import time
from datetime import date, datetime
from pathlib import Path
from typing import Any

import requests

from app.core.database import SessionLocal
from app.tasks.coletores.cooperacao_dou import (
    MateriaDou,
    _identificar_pais_no_texto,
    _normalizar,
    _parse_data_br,
    carregar_ies_cadastradas,
    corresponde_ies,
    extrair_materias_xml,
    iterar_xmls_entrada,
    processar_entrada as processar_secao3_acordos,
)
from app.tasks.lib import contexto_db
from app.tasks.lib.ingestao import registrar_execucao_coletor, upsert_ingestao


INLABS_BASE = "https://inlabs.in.gov.br"

_TERMOS_AFASTAMENTO = (
    "afastamento do pais",
    "autoriza o afastamento",
    "autorizar o afastamento",
    "missao oficial",
    "missao no exterior",
    "viagem ao exterior",
)


def baixar_zips_inlabs(
    *,
    data_ref: date,
    secoes: list[str],
    destino: Path,
    email: str,
    senha: str,
) -> list[Path]:
    """
    Executa o fluxo oficial de login e download do INLABS.
    Lança RuntimeError com orientação clara se o WAF rejeitar a requisição.
    """
    sess = requests.Session()
    sess.headers.update(
        {
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }
    )

    resp_login = sess.post(
        f"{INLABS_BASE}/logar.php",
        data={"email": email, "password": senha},
        timeout=30,
        allow_redirects=True,
    )
    if "Request Rejected" in resp_login.text or resp_login.status_code >= 400:
        raise RuntimeError(
            "INLABS bloqueou a requisição automatizada via WAF (Request Rejected). "
            "Baixe os ZIPs em ambiente autorizado e informe --entrada <pasta_ou_zip>."
        )
    if not sess.cookies.get("inlabs_session_cookie"):
        raise RuntimeError("Falha de autenticação no INLABS (cookie de sessão ausente).")

    data_iso = data_ref.strftime("%Y-%m-%d")
    baixados: list[Path] = []
    for secao in secoes:
        sec_up = secao.strip().upper()
        nome_zip = f"{data_iso}-{sec_up}.zip"
        url_dl = f"{INLABS_BASE}/index.php?p={data_iso}&dl={nome_zip}"
        r_zip = sess.get(url_dl, timeout=60)
        if r_zip.status_code == 200 and r_zip.content[:2] == b"PK":
            arq = destino / nome_zip
            arq.write_bytes(r_zip.content)
            baixados.append(arq)
    return baixados


def eh_afastamento_pais(materia: MateriaDou) -> bool:
    norm = _normalizar(f"{materia.art_type} {materia.identifica} {materia.texto[:800]}")
    return any(t in norm for t in _TERMOS_AFASTAMENTO)


def extrair_dados_afastamento(materia: MateriaDou) -> dict[str, Any]:
    """Extrai servidor, país, período e finalidade de portaria de afastamento do DOU."""
    texto = materia.texto
    servidor = ""
    m_serv = re.search(
        r"(?:afastamento\s+do\s+Pa[íi]s\s+(?:do|da)\s+(?:servidor(?:a)?|docente|professor(?:a)?)\s+)([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç\s]{4,90}?)(?:,|\.|matr[íi]cula|SIAPE|para)",
        texto,
        flags=re.IGNORECASE,
    )
    if m_serv:
        servidor = m_serv.group(1).strip(" ,.")

    datas_br = re.findall(r"\b(\d{2}/\d{2}/\d{4})\b", texto)
    dt_ini = _parse_data_br(datas_br[0]) if len(datas_br) >= 1 else materia.pub_date
    dt_fim = _parse_data_br(datas_br[1]) if len(datas_br) >= 2 else None
    pais = _identificar_pais_no_texto(texto)

    return {
        "fonte_externa_id": materia.fonte_externa_id,
        "ato": materia.identifica or materia.art_type,
        "servidor": servidor or None,
        "pais_destino": pais,
        "data_publicacao": materia.pub_date.isoformat() if materia.pub_date else None,
        "data_inicio": dt_ini.isoformat() if dt_ini else None,
        "data_fim": dt_fim.isoformat() if dt_fim else None,
        "ano": (dt_ini or materia.pub_date).year if (dt_ini or materia.pub_date) else None,
        "trecho": texto[:1000],
    }


def processar_secao2_afastamentos(
    entrada: Path,
    *,
    rede_filtro: str | None = None,
    ies_filtro: str | None = None,
    dry_run: bool = False,
    limite: int | None = None,
) -> dict[str, int]:
    """Varre XMLs/ZIPs do DOU em busca de portarias de afastamento do país das IES."""
    stats = {"lidos": 0, "afastamentos_ies": 0, "escritos": 0, "erros": 0}
    with SessionLocal() as db:
        ies_lista = carregar_ies_cadastradas(db, rede_filtro=rede_filtro, ies_filtro=ies_filtro)
        if not ies_lista:
            return stats

        for origem, xml_bytes in iterar_xmls_entrada(entrada):
            for materia in extrair_materias_xml(xml_bytes, origem=origem):
                stats["lidos"] += 1
                if not eh_afastamento_pais(materia):
                    continue
                for ies in ies_lista:
                    if not corresponde_ies(materia, ies):
                        continue
                    stats["afastamentos_ies"] += 1
                    dados = extrair_dados_afastamento(materia)
                    titulo = (
                        f"Afastamento: {dados['servidor']}"
                        if dados.get("servidor")
                        else (dados.get("ato") or "Portaria de Afastamento do País")
                    )
                    upsert_ingestao(
                        db,
                        rede_id=ies.rede_id,
                        ies=ies.ies,
                        fonte="dou_secao2",
                        categoria="afastamento",
                        chave_externa=materia.fonte_externa_id,
                        ano_referencia=dados.get("ano"),
                        titulo=titulo,
                        dados=dados,
                        dry_run=dry_run,
                    )
                    stats["escritos"] += 1
                    if limite and stats["escritos"] >= limite:
                        if not dry_run:
                            db.commit()
                        return stats

        if not dry_run and stats["escritos"] > 0:
            db.commit()
    return stats


def executar(
    *,
    rede: str,
    entrada: Path | None = None,
    data_ref: date | None = None,
    secoes: list[str] | None = None,
    ies_filtro: str | None = None,
    dry_run: bool = False,
    limite: int | None = None,
    usar_ror: bool = True,
) -> dict[str, Any]:
    t0 = time.time()
    avisos: list[str] = []
    secoes_ef = secoes or ["DO2", "DO3"]
    erros = 0

    with tempfile.TemporaryDirectory() as tmp_dir:
        caminho_entrada = entrada
        if caminho_entrada is None:
            email = os.getenv("INLABS_EMAIL", "").strip()
            senha = os.getenv("INLABS_SENHA", "").strip()
            if not email or not senha:
                raise RuntimeError(
                    "Informe --entrada <arquivo_ou_pasta> ou defina INLABS_EMAIL e INLABS_SENHA."
                )
            alvo = Path(tmp_dir)
            baixados = baixar_zips_inlabs(
                data_ref=data_ref or date.today(),
                secoes=secoes_ef,
                destino=alvo,
                email=email,
                senha=senha,
            )
            if not baixados:
                avisos.append("Nenhum ZIP retornado pelo INLABS para a data informada.")
            caminho_entrada = alvo

        st_sec3 = processar_secao3_acordos(
            entrada=caminho_entrada,
            rede_filtro=rede,
            ies_filtro=ies_filtro,
            dry_run=dry_run,
            limite=limite,
            usar_ror=usar_ror,
        )
        st_sec2 = processar_secao2_afastamentos(
            entrada=caminho_entrada,
            rede_filtro=rede,
            ies_filtro=ies_filtro,
            dry_run=dry_run,
            limite=limite,
        )

    with SessionLocal() as db:
        registrar_execucao_coletor(
            db,
            rede_id=rede,
            nome="dou_inlabs",
            descricao="Coleta DOU Seção 3 (acordos) e Seção 2 (afastamentos do país)",
            lidos=st_sec3["lidos"] + st_sec2["lidos"],
            escritos=st_sec3["inseridos"] + st_sec2["escritos"],
            erros=erros + st_sec3["erros"] + st_sec2["erros"],
            avisos=avisos,
            duracao_s=time.time() - t0,
            dry_run=dry_run,
        )
        if not dry_run:
            db.commit()

    return {"secao3_acordos": st_sec3, "secao2_afastamentos": st_sec2, "avisos": avisos}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rede", help="ID da rede (default: CGT_REDE)")
    parser.add_argument("--ies", help="Sigla da IES específica (ex.: UFG)")
    parser.add_argument("--entrada", help="Caminho para .xml, .zip ou diretório de XMLs/ZIPs")
    parser.add_argument("--data", help="Data AAAA-MM-DD para download no INLABS")
    parser.add_argument("--secoes", default="DO2,DO3", help="Seções INLABS (ex.: DO2,DO3)")
    parser.add_argument("--sem-ror", action="store_true")
    parser.add_argument("--limite", type=int)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    rede = contexto_db.definir_rede(args.rede)
    dt = datetime.strptime(args.data, "%Y-%m-%d").date() if args.data else None
    entrada = Path(args.entrada) if args.entrada else None
    if entrada is not None and not entrada.exists():
        print(f"[ERRO] Caminho não encontrado: {entrada}")
        return 2

    res = executar(
        rede=rede,
        entrada=entrada,
        data_ref=dt,
        secoes=[s.strip() for s in args.secoes.split(",") if s.strip()],
        ies_filtro=args.ies,
        dry_run=args.dry_run,
        limite=args.limite,
        usar_ror=not args.sem_ror,
    )
    print(f"[dou_inlabs] rede={rede} resultado={res}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
