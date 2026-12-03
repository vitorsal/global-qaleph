# -*- coding: utf-8 -*-
"""Importação assistida de planilhas padronizadas (CSV/XLSX) — Seções 3.1 e 5.3.

Carga histórica da linha de base (2017–2024), PPGs e produções intelectuais. Cada linha é
validada pelo mesmo schema Pydantic do cadastro manual e gravada pelo service já existente
(zero duplicação de regra); o relatório devolve, por linha, o que foi importado ou o erro.
"""

from __future__ import annotations

import csv
import io
import unicodedata
from typing import Any

from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.schemas.indicadores import DimensaoBaselineItemCreate
from app.schemas.planejamento import TemaPpgCreate
from app.schemas.producoes import ProducaoIntelectualCreate
from app.services import indicadores_service, planejamento_service, producoes_service


TAMANHO_MAX_BYTES = 5 * 1024 * 1024
LINHAS_MAX = 5000
EXTENSOES = (".csv", ".xlsx")

_VERDADEIRO = {"1", "true", "sim", "s", "yes", "y", "x"}
_FALSO = {"0", "false", "nao", "não", "n", "no", ""}
_CAMPOS_BOOL = {
    "is_veiculo_internacional",
    "is_destaque_impacto",
    "possui_credito_capes",
    "registrado_lattes_inpi",
    "is_ppg_em_rede",
    "declaracao_sem_sombreamento",
    "is_ies_coordenadora",
    "elegivel_fomento",
}
_CAMPOS_LISTA = {"paises_coautores"}

# tipo → (campo da IES usado no escopo, colunas obrigatórias)
TIPOS: dict[str, tuple[str, tuple[str, ...]]] = {
    "baseline": ("ies", ("ies", "dimensao", "subdimensao_codigo", "ano_referencia", "valor")),
    "ppgs": ("ies", ("ies", "codigo_ppg", "nome_ppg", "nota")),
    "producoes": ("instituicao_id", ("instituicao_id", "tema_id", "titulo")),
}


def _norm_cabecalho(v: Any) -> str:
    texto = unicodedata.normalize("NFKD", str(v or "")).encode("ascii", "ignore").decode()
    return texto.strip().lower().replace(" ", "_").replace("-", "_")


def _celula(v: Any) -> Any:
    if v is None:
        return None
    if isinstance(v, str):
        v = v.strip()
        return v or None
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def ler_planilha(nome: str, conteudo: bytes) -> list[dict[str, Any]]:
    """Lê CSV (`,` ou `;`, UTF-8) ou XLSX (1ª aba) e devolve as linhas como dicionários."""
    nome_l = (nome or "").lower()
    if not nome_l.endswith(EXTENSOES):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Envie um arquivo .csv ou .xlsx."
        )
    if len(conteudo) > TAMANHO_MAX_BYTES:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "Planilha acima de 5 MB.")
    if nome_l.endswith(".xlsx"):
        from openpyxl import load_workbook

        try:
            wb = load_workbook(io.BytesIO(conteudo), read_only=True, data_only=True)
            linhas = [list(r) for r in wb.worksheets[0].iter_rows(values_only=True)]
        except Exception as exc:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "Planilha XLSX inválida ou corrompida."
            ) from exc
    else:
        try:
            texto = conteudo.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "CSV deve estar em UTF-8."
            ) from exc
        amostra = texto[:2048]
        delim = ";" if amostra.count(";") > amostra.count(",") else ","
        linhas = list(csv.reader(io.StringIO(texto), delimiter=delim))
    linhas = [r for r in linhas if any(_celula(c) is not None for c in r)]
    if len(linhas) < 2:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "A planilha precisa de cabeçalho e ao menos 1 linha.",
        )
    if len(linhas) - 1 > LINHAS_MAX:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"Limite de {LINHAS_MAX} linhas por planilha."
        )
    cab = [_norm_cabecalho(c) for c in linhas[0]]
    return [
        {cab[i]: _celula(v) for i, v in enumerate(r) if i < len(cab) and cab[i]} for r in linhas[1:]
    ]


def _normalizar_linha(linha: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in linha.items():
        if v is None:
            continue
        if k in _CAMPOS_BOOL:
            s = str(v).strip().lower()
            if s in _VERDADEIRO:
                v = True
            elif s in _FALSO:
                v = False
        elif k in _CAMPOS_LISTA:
            v = [p.strip().upper() for p in str(v).replace(";", ",").split(",") if p.strip()]
        out[k] = v
    return out


def _mensagem_erro(exc: Exception) -> str:
    if isinstance(exc, ValidationError):
        return "; ".join(
            f"{'.'.join(str(p) for p in e['loc']) or 'linha'}: {e['msg']}" for e in exc.errors()
        )
    if isinstance(exc, HTTPException):
        return str(exc.detail)
    return "Falha ao gravar a linha."


def _validar(tipo: str, dados: dict[str, Any]):
    if tipo == "baseline":
        return DimensaoBaselineItemCreate(**{"fonte": "outro", **dados})
    if tipo == "ppgs":
        return TemaPpgCreate(**dados)
    return ProducaoIntelectualCreate(**{"fase_projeto": "DIAGNOSTICO_2017_2024", **dados})


def _gravar(db: Session, rede_id: str, tipo: str, modelo: Any) -> None:
    if tipo == "baseline":
        indicadores_service.criar_baseline_item(db, rede_id, modelo)
    elif tipo == "ppgs":
        planejamento_service.vincular_ppg_tema(db, rede_id, modelo)
    else:
        producoes_service.criar_producao(db, rede_id, modelo)


def importar(
    db: Session,
    rede_id: str,
    tipo: str,
    linhas: list[dict[str, Any]],
    *,
    ies_escopo: str | None = None,
    somente_validar: bool = False,
) -> dict[str, Any]:
    """Valida (e, se `somente_validar` for falso, grava) cada linha; devolve o relatório."""
    if tipo not in TIPOS:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"Tipo inválido. Use: {', '.join(TIPOS)}."
        )
    campo_ies, obrigatorias = TIPOS[tipo]
    erros: list[dict[str, Any]] = []
    importados = 0
    for idx, bruta in enumerate(linhas, start=2):  # linha 1 = cabeçalho
        dados = _normalizar_linha(bruta)
        faltando = [c for c in obrigatorias if dados.get(c) in (None, "")]
        if faltando:
            erros.append(
                {"linha": idx, "erro": f"Campos obrigatórios ausentes: {', '.join(faltando)}."}
            )
            continue
        if (
            ies_escopo
            and str(dados.get(campo_ies, "")).strip().lower() != ies_escopo.strip().lower()
        ):
            erros.append({"linha": idx, "erro": f"IES fora do seu escopo ({ies_escopo})."})
            continue
        try:
            modelo = _validar(tipo, dados)
            if not somente_validar:
                _gravar(db, rede_id, tipo, modelo)
            importados += 1
        except (ValidationError, HTTPException) as exc:
            if not somente_validar:
                db.rollback()
            erros.append({"linha": idx, "erro": _mensagem_erro(exc)})
        except Exception:
            if not somente_validar:
                db.rollback()
            erros.append({"linha": idx, "erro": "Falha ao gravar a linha."})
    return {
        "tipo": tipo,
        "somente_validacao": somente_validar,
        "total_linhas": len(linhas),
        "importados": importados,
        "com_erro": len(erros),
        "erros": erros,
    }
