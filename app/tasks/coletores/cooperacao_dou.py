# -*- coding: utf-8 -*-
"""
cooperacao_dou.py — Coleta extratos de convênios/acordos de cooperação do DOU (Seção 3).

Lê arquivos XML ou ZIPs mensais da Base de Dados Abertos do DOU
(https://www.in.gov.br/acesso-a-informacao/dados-abertos/base-de-dados ou INLABS),
filtra matérias ligadas às instituições cadastradas em `diagnostico_ies` e grava
os acordos internacionais em `acordos_cooperacao` com deduplicação por `fonte_externa_id`.

Uso:
    python -m app.tasks.coletores.cooperacao_dou --entrada ./dados_dou --dry-run
    python -m app.tasks.coletores.cooperacao_dou --entrada ./S03_2025_01.zip --ies UFG
    python -m app.tasks.coletores.cooperacao_dou --entrada ./dados_dou --rede gaia
"""

from __future__ import annotations

import argparse
import hashlib
import html
import re
import sys
import zipfile
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import TYPE_CHECKING
from xml.etree import ElementTree as ET

from app.core.database import SessionLocal
from app.core.geografia import derivar_continente_por_pais, is_pais_brics
from app.models.cooperacao import AcordoCooperacao
from app.models.rede import DiagnosticoIes
from app.tasks.lib.coletor import http_json, sem_acento


if TYPE_CHECKING:
    from collections.abc import Iterable


ROR_API = "https://api.ror.org/v2/organizations"

TIPOS_ATO_COOPERACAO = (
    "extrato de convenio",
    "extrato de acordo",
    "extrato de termo de cooperacao",
    "extrato de protocolo de intencoes",
    "extrato de memorando de entendimento",
    "acordo de cooperacao",
    "termo de cooperacao",
)

TERMOS_MULTISSETORIAL = (
    "ltda",
    "s.a.",
    "s/a",
    "inc.",
    "corp",
    "gmbh",
    "empresa",
    "industria",
    "fundacao",
    "associacao",
    "instituto privado",
    "ong",
    "ministerio",
    "prefeitura",
    "secretaria",
    "banco",
)

PAISES_CONHECIDOS = {
    "alemanha": "Alemanha",
    "germany": "Alemanha",
    "argentina": "Argentina",
    "australia": "Austrália",
    "austria": "Áustria",
    "belgica": "Bélgica",
    "belgium": "Bélgica",
    "canada": "Canadá",
    "chile": "Chile",
    "china": "China",
    "colombia": "Colômbia",
    "coreia do sul": "Coreia do Sul",
    "south korea": "Coreia do Sul",
    "espanha": "Espanha",
    "spain": "Espanha",
    "estados unidos": "Estados Unidos",
    "united states": "Estados Unidos",
    "eua": "Estados Unidos",
    "franca": "França",
    "france": "França",
    "holanda": "Países Baixos",
    "paises baixos": "Países Baixos",
    "netherlands": "Países Baixos",
    "india": "Índia",
    "inglaterra": "Reino Unido",
    "reino unido": "Reino Unido",
    "united kingdom": "Reino Unido",
    "italia": "Itália",
    "italy": "Itália",
    "japao": "Japão",
    "japan": "Japão",
    "mexico": "México",
    "noruega": "Noruega",
    "norway": "Noruega",
    "peru": "Peru",
    "polonia": "Polônia",
    "portugal": "Portugal",
    "russia": "Rússia",
    "suecia": "Suécia",
    "sweden": "Suécia",
    "suica": "Suíça",
    "switzerland": "Suíça",
    "uruguai": "Uruguai",
}

_RE_TAGS = re.compile(r"<[^>]+>")
_RE_ESPACOS = re.compile(r"\s+")
_RE_DATA_BR = re.compile(r"\b(\d{2})/(\d{2})/(\d{4})\b")


@dataclass
class IesAlvo:
    ies: str
    rede_id: str
    nome_completo: str
    cnpj: str


@dataclass
class MateriaDou:
    fonte_externa_id: str
    identifica: str
    art_type: str
    pub_date: date | None
    texto: str
    origem: str


def _normalizar(texto: str | None) -> str:
    return _RE_ESPACOS.sub(" ", sem_acento(texto or "").lower()).strip()


def _limpar_html(raw: str | None) -> str:
    if not raw:
        return ""
    desescapado = html.unescape(raw)
    sem_tags = _RE_TAGS.sub(" ", desescapado)
    return _RE_ESPACOS.sub(" ", sem_tags).strip()


def _formatar_cnpj(cnpj: str | None) -> str:
    digitos = re.sub(r"\D", "", cnpj or "")
    if len(digitos) != 14:
        return ""
    return f"{digitos[:2]}.{digitos[2:5]}.{digitos[5:8]}/{digitos[8:12]}-{digitos[12:]}"


def _parse_data_br(valor: str | None) -> date | None:
    if not valor:
        return None
    m = _RE_DATA_BR.search(valor)
    if not m:
        return None
    try:
        return datetime.strptime(m.group(0), "%d/%m/%Y").date()
    except ValueError:
        return None


def extrair_materias_xml(conteudo_xml: bytes | str, origem: str = "") -> list[MateriaDou]:
    """Extrai matérias `<article>` de um XML do DOU (formato INLABS / Dados Abertos)."""
    if isinstance(conteudo_xml, bytes):
        texto_xml = conteudo_xml.decode("utf-8", errors="replace")
    else:
        texto_xml = conteudo_xml

    try:
        raiz = ET.fromstring(texto_xml)
    except ET.ParseError:
        return []

    articles = [raiz] if raiz.tag == "article" else list(raiz.iter("article"))
    materias: list[MateriaDou] = []

    for art in articles:
        art_id = (art.attrib.get("id") or "").strip()
        art_type = (art.attrib.get("artType") or art.attrib.get("name") or "").strip()
        pub_date = _parse_data_br(art.attrib.get("pubDate"))

        body = art.find("body")
        identifica = _limpar_html(
            (body.findtext("Identifica") if body is not None else None)
            or art.findtext("Identifica")
            or art.attrib.get("name")
            or ""
        )
        texto = _limpar_html(
            (body.findtext("Texto") if body is not None else None) or art.findtext("Texto") or ""
        )

        if not texto and not identifica:
            continue

        if not art_id:
            digest = hashlib.sha1(f"{identifica}|{pub_date}|{texto[:200]}".encode()).hexdigest()[
                :16
            ]
            art_id = digest

        materias.append(
            MateriaDou(
                fonte_externa_id=f"dou:{art_id}",
                identifica=identifica,
                art_type=art_type,
                pub_date=pub_date,
                texto=texto,
                origem=origem,
            )
        )

    return materias


def iterar_xmls_entrada(caminho: Path) -> Iterable[tuple[str, bytes]]:
    """Itera `(nome_origem, bytes_xml)` a partir de arquivo `.xml`, `.zip` ou diretório."""
    if caminho.is_file():
        sufixo = caminho.suffix.lower()
        if sufixo == ".xml":
            yield str(caminho), caminho.read_bytes()
        elif sufixo == ".zip":
            with zipfile.ZipFile(caminho, "r") as zf:
                for nome in sorted(zf.namelist()):
                    if nome.lower().endswith(".xml"):
                        yield f"{caminho.name}:{nome}", zf.read(nome)
        return

    if caminho.is_dir():
        for item in sorted(caminho.rglob("*")):
            if not item.is_file():
                continue
            sufixo = item.suffix.lower()
            if sufixo == ".xml":
                yield str(item), item.read_bytes()
            elif sufixo == ".zip":
                with zipfile.ZipFile(item, "r") as zf:
                    for nome in sorted(zf.namelist()):
                        if nome.lower().endswith(".xml"):
                            yield f"{item.name}:{nome}", zf.read(nome)


def eh_extrato_cooperacao(materia: MateriaDou) -> bool:
    """Verifica se a matéria trata de extrato de convênio ou acordo de cooperação."""
    cab = _normalizar(f"{materia.art_type} {materia.identifica} {materia.texto[:180]}")
    return any(t in cab for t in TIPOS_ATO_COOPERACAO)


def corresponde_ies(materia: MateriaDou, ies: IesAlvo) -> bool:
    """Verifica se o CNPJ ou o nome completo da IES aparece na matéria."""
    texto_norm = _normalizar(f"{materia.identifica} {materia.texto}")
    if ies.cnpj:
        digitos = re.sub(r"\D", "", ies.cnpj)
        fmt = _formatar_cnpj(digitos)
        if digitos and (digitos in materia.texto or (fmt and fmt in materia.texto)):
            return True
    nome_norm = _normalizar(ies.nome_completo)
    return bool(nome_norm and len(nome_norm) >= 6 and nome_norm in texto_norm)


def extrair_campos_extrato(materia: MateriaDou, ies: IesAlvo) -> dict:
    """Extrai parceiro, objeto, datas de assinatura/vigência e finalidade do texto do extrato."""
    # Extratos têm poucos KB; o teto limita o custo dos regex com `.+?` + lookahead abaixo
    # (SonarCloud python:S8786, tarefa 63) se vier uma matéria anômala.
    texto = materia.texto[:20_000]

    # Partícipes / Convenentes / Parceiro
    parceiro = ""
    m_part = re.search(
        r"(?:Part[íi]cipes|Convenentes|Signat[áa]rios|Celebrantes)\s*[:\-]\s*(.+?)(?=\.\s+(?:Objeto|Vig[êe]ncia|Valor|Data|Processo|Fundamento|Esp[ée]cie)|$)",
        texto,
        flags=re.IGNORECASE,
    )
    if m_part:
        bruto = m_part.group(1)
        partes = [p.strip(" .;,-") for p in re.split(r";|\be\b|\s+/\s+", bruto) if p.strip()]
        nome_ies_norm = _normalizar(ies.nome_completo)
        sigla_norm = _normalizar(ies.ies)
        candidatos = [
            p
            for p in partes
            if nome_ies_norm not in _normalizar(p) and _normalizar(p) != sigla_norm and len(p) >= 3
        ]
        if candidatos:
            parceiro = candidatos[0][:250]

    # Objeto
    objeto = ""
    m_obj = re.search(
        r"Objeto\s*[:\-]\s*(.+?)(?=\.\s+(?:Vig[êe]ncia|Valor|Data|Processo|Recursos|Dotação|Signat[áa]rios)|$)",
        texto,
        flags=re.IGNORECASE,
    )
    if m_obj:
        objeto = m_obj.group(1).strip(" .")

    # Data de assinatura / início
    data_inicio = materia.pub_date
    m_ass = re.search(
        r"(?:Data\s+de\s+Assinatura|Assinatura|Assinado\s+em)\s*[:\-]?\s*(\d{2}/\d{2}/\d{4})",
        texto,
        flags=re.IGNORECASE,
    )
    if m_ass:
        data_inicio = _parse_data_br(m_ass.group(1)) or data_inicio

    # Vigência / data fim
    data_fim = None
    m_vig = re.search(
        r"Vig[êe]ncia\s*[:\-]\s*[^\n.]*?(\d{2}/\d{2}/\d{4})\s*(?:a|até|\-)\s*(\d{2}/\d{2}/\d{4})",
        texto,
        flags=re.IGNORECASE,
    )
    if m_vig:
        data_inicio = _parse_data_br(m_vig.group(1)) or data_inicio
        data_fim = _parse_data_br(m_vig.group(2))

    # Classificação de finalidade e tipo
    texto_norm = _normalizar(f"{objeto} {texto[:500]}")
    finalidade = "PESQUISA_CONJUNTA"
    if "cotutela" in texto_norm or "dupla titulacao" in texto_norm:
        finalidade = "COTUTELA_DUPLA_TITULACAO"
    elif "mobilidade" in texto_norm or "intercambio" in texto_norm:
        finalidade = "MOBILIDADE"
    elif "rede" in texto_norm or "consorcio" in texto_norm:
        finalidade = "REDES_CONSORCIOS"

    parceiro_norm = _normalizar(parceiro)
    tipo_parceria = (
        "MULTISSETORIAL_INOVACAO"
        if any(t in parceiro_norm for t in TERMOS_MULTISSETORIAL)
        else "ACADEMICA_CIENTIFICA"
    )

    data_ref = data_inicio or materia.pub_date
    prefixo_dou = (
        f"[DOU {materia.pub_date.strftime('%d/%m/%Y')}] " if materia.pub_date else "[DOU] "
    )
    descricao = f"{prefixo_dou}{objeto or texto[:500]}".strip()

    return {
        "nome_parceiro": parceiro,
        "data_inicio": data_inicio,
        "data_fim": data_fim,
        "ano": data_ref.year if data_ref else None,
        "descricao": descricao[:2000],
        "finalidade": finalidade,
        "tipo_parceria": tipo_parceria,
    }


def _identificar_pais_no_texto(texto: str) -> str | None:
    norm = _normalizar(texto)
    for chave, nome_pt in PAISES_CONHECIDOS.items():
        if re.search(rf"\b{re.escape(chave)}\b", norm):
            return nome_pt
    return None


def resolver_pais_parceiro(
    nome_parceiro: str,
    texto_completo: str,
    cache_ror: dict[str, str | None],
    usar_ror: bool = True,
) -> str | None:
    """Identifica o país do parceiro via ROR API (com cache) ou por menção explícita no texto."""
    if nome_parceiro:
        chave = _normalizar(nome_parceiro)
        if chave in cache_ror:
            return cache_ror[chave]

        if usar_ror:
            try:
                res = http_json(ROR_API, params={"query": nome_parceiro}, pausa=0.35)
                itens = (res or {}).get("items") or []
                if itens:
                    locs = itens[0].get("locations") or []
                    pais = (
                        (locs[0].get("geonames_details") or {}).get("country_name") or ""
                    ).strip()
                    if pais:
                        cache_ror[chave] = pais
                        return pais
            except RuntimeError:
                pass
        cache_ror[chave] = None

    return _identificar_pais_no_texto(texto_completo)


def _eh_brasil(pais: str | None) -> bool:
    return _normalizar(pais) in {"brazil", "brasil"}


def carregar_ies_cadastradas(
    session, rede_filtro: str | None = None, ies_filtro: str | None = None
) -> list[IesAlvo]:
    q = session.query(DiagnosticoIes)
    if rede_filtro:
        q = q.filter(DiagnosticoIes.rede_id == rede_filtro)
    if ies_filtro:
        q = q.filter(DiagnosticoIes.ies == ies_filtro.upper())
    registros = q.all()
    return [
        IesAlvo(
            ies=r.ies,
            rede_id=r.rede_id,
            nome_completo=(r.nome_completo or "").strip(),
            cnpj=(r.cnpj or "").strip(),
        )
        for r in registros
        if (r.nome_completo or "").strip() or (r.cnpj or "").strip()
    ]


def processar_entrada(
    entrada: Path,
    rede_filtro: str | None = None,
    ies_filtro: str | None = None,
    dry_run: bool = False,
    limite: int | None = None,
    incluir_nacionais: bool = False,
    usar_ror: bool = True,
) -> dict[str, int]:
    """Executa a coleta de extratos do DOU e retorna contadores de execução."""
    stats = {
        "lidos": 0,
        "extratos_ies": 0,
        "inseridos": 0,
        "duplicados": 0,
        "nacionais_ignorados": 0,
        "sem_pais": 0,
        "erros": 0,
    }
    cache_ror: dict[str, str | None] = {}

    with SessionLocal() as session:
        ies_lista = carregar_ies_cadastradas(
            session, rede_filtro=rede_filtro, ies_filtro=ies_filtro
        )
        if not ies_lista:
            print("[AVISO] Nenhuma IES com nome_completo ou cnpj encontrada em diagnostico_ies.")
            return stats

        existentes = {
            (r.rede_id, r.instituicao_id, r.fonte_externa_id)
            for r in session.query(
                AcordoCooperacao.rede_id,
                AcordoCooperacao.instituicao_id,
                AcordoCooperacao.fonte_externa_id,
            )
            .filter(AcordoCooperacao.fonte_externa_id.isnot(None))
            .all()
        }

        for origem, xml_bytes in iterar_xmls_entrada(entrada):
            for materia in extrair_materias_xml(xml_bytes, origem=origem):
                stats["lidos"] += 1
                if not eh_extrato_cooperacao(materia):
                    continue

                for ies in ies_lista:
                    if not corresponde_ies(materia, ies):
                        continue

                    stats["extratos_ies"] += 1
                    chave = (ies.rede_id, ies.ies, materia.fonte_externa_id)
                    if chave in existentes:
                        stats["duplicados"] += 1
                        continue

                    campos = extrair_campos_extrato(materia, ies)
                    if not campos["nome_parceiro"]:
                        stats["erros"] += 1
                        continue

                    pais = resolver_pais_parceiro(
                        campos["nome_parceiro"],
                        materia.texto,
                        cache_ror=cache_ror,
                        usar_ror=usar_ror,
                    )
                    if not pais:
                        stats["sem_pais"] += 1
                        continue

                    if _eh_brasil(pais) and not incluir_nacionais:
                        stats["nacionais_ignorados"] += 1
                        continue

                    regiao = derivar_continente_por_pais(pais)
                    if not regiao:
                        stats["sem_pais"] += 1
                        continue

                    acordo = AcordoCooperacao(
                        rede_id=ies.rede_id,
                        instituicao_id=ies.ies,
                        nome_parceiro=campos["nome_parceiro"],
                        pais=pais,
                        regiao_geografica=regiao,
                        is_brics=is_pais_brics(pais),
                        tipo_parceria=campos["tipo_parceria"],
                        finalidade=campos["finalidade"],
                        nivel_abrangencia="institucional",
                        data_inicio=campos["data_inicio"],
                        data_fim=campos["data_fim"],
                        status="ativo",
                        descricao=campos["descricao"],
                        ano=campos["ano"],
                        fonte_externa_id=materia.fonte_externa_id,
                    )

                    if not dry_run:
                        session.add(acordo)
                        existentes.add(chave)

                    stats["inseridos"] += 1
                    print(
                        f"  + [{ies.rede_id}/{ies.ies}] {campos['nome_parceiro'][:42]:<42} "
                        f"({pais} · {regiao}) [{materia.fonte_externa_id}]"
                    )

                    if limite and stats["inseridos"] >= limite:
                        if not dry_run:
                            session.commit()
                        return stats

        if not dry_run and stats["inseridos"] > 0:
            session.commit()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Importa extratos de convênios/acordos do DOU (XML/ZIP) para acordos_cooperacao"
    )
    parser.add_argument(
        "--entrada",
        required=True,
        help="Caminho para arquivo .xml, .zip ou diretório com XMLs/ZIPs da Seção 3 do DOU",
    )
    parser.add_argument("--rede", help="Filtrar por rede_id específica")
    parser.add_argument("--ies", help="Filtrar por sigla da IES (ex: UFG)")
    parser.add_argument("--dry-run", action="store_true", help="Simula sem gravar no banco")
    parser.add_argument("--limite", type=int, help="Para após inserir N acordos")
    parser.add_argument(
        "--incluir-nacionais",
        action="store_true",
        help="Inclui também parceiros brasileiros (padrão: apenas internacionais)",
    )
    parser.add_argument(
        "--sem-ror",
        action="store_true",
        help="Não consulta API externa do ROR (usa apenas detecção textual de país)",
    )
    args = parser.parse_args()

    entrada = Path(args.entrada)
    if not entrada.exists():
        print(f"[ERRO] Caminho não encontrado: {entrada}")
        return 2

    print(f"\n{'=' * 70}")
    print(f"cooperacao_dou · entrada={entrada}{' · DRY-RUN' if args.dry_run else ''}")
    print(f"{'=' * 70}")

    stats = processar_entrada(
        entrada=entrada,
        rede_filtro=args.rede,
        ies_filtro=args.ies,
        dry_run=args.dry_run,
        limite=args.limite,
        incluir_nacionais=args.incluir_nacionais,
        usar_ror=not args.sem_ror,
    )

    print(
        f"\nResumo: lidos={stats['lidos']} extratos_ies={stats['extratos_ies']} "
        f"inseridos={stats['inseridos']} duplicados={stats['duplicados']} "
        f"nacionais_ignorados={stats['nacionais_ignorados']} "
        f"sem_pais={stats['sem_pais']} erros={stats['erros']}\n"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
