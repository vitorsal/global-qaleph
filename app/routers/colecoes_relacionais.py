# -*- coding: utf-8 -*-
"""
colecoes_relacionais.py — Router relacional unificado para as entidades da Onda 0.
Rotas genéricas (listar/obter/criar/atualizar/excluir) sobre tabelas PostgreSQL tipadas,
registrado antes de legacy_genericos.router em app/main.py.
"""

import re
import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from pydantic import ValidationError
from sqlalchemy import Boolean, Date, DateTime, Integer, Numeric
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.events import dispatch
from app.core.security import (
    exigir_membro_da_rede,
    gerar_hash_cpf,
    obter_usuario_logado,
    verificar_pertencimento_rede,
)
from app.models.acesso import Pedido
from app.models.onda0_entidades import (
    AcolhimentoIah,
    BeneficiarioRede,
    BolsaCota,
    ComunicacaoPpg,
    DespesaRede,
    DiagnosticoSwot,
    DocumentoRede,
    EditalInterno,
    PropriedadeIntelectual,
    RepasseRecurso,
    ReuniaoRede,
    RiscoInstitucional,
    TermoOutorga,
)
from app.models.plataforma import Chamado, SolicitacaoComiteGestor
from app.schemas.colecoes_onda0 import SCHEMAS_RELACIONAIS


router = APIRouter(prefix="/api", tags=["Coleções Relacionais (Onda 0)"])

MODELOS_RELACIONAIS: dict[str, type] = {
    "riscos": RiscoInstitucional,
    "reunioes": ReuniaoRede,
    "termos": TermoOutorga,
    "despesas": DespesaRede,
    "repasses": RepasseRecurso,
    "comunicacao_ppgs": ComunicacaoPpg,
    "acolhimento_iah": AcolhimentoIah,
    "propriedade_intelectual": PropriedadeIntelectual,
    "documentos": DocumentoRede,
    "editais_internos": EditalInterno,
    "bolsas_cotas": BolsaCota,
    "beneficiarios": BeneficiarioRede,
    "diagnostico_swot": DiagnosticoSwot,
    "pedidos": Pedido,
    "chamados": Chamado,
    "solicitacoes_comite_gestor": SolicitacaoComiteGestor,
}

# Modelos cujos campos variáveis (dados_extras) voltam "achatados" na resposta,
# no mesmo nível das colunas, como o frontend lia do documento JSONB legado.
MODELOS_EXTRAS_ACHATADOS: tuple[type, ...] = (Pedido, Chamado, DespesaRede)


# Coleções com um único registro por rede, pedido pelo front com um id fixo.
DOC_UNICO_POR_REDE = {"diagnostico_swot": "rede"}

# Coleções que exigem vínculo ativo do usuário com a rede (além de estar logado).
COLECOES_COM_PERTENCIMENTO = {"pedidos"}


def _validar_colecao(colecao: str) -> type:
    modelo = MODELOS_RELACIONAIS.get(colecao)
    if not modelo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Coleção relacional '{colecao}' não encontrada.",
        )
    return modelo


# Coleções globais cuja leitura/alteração é exclusiva da plataforma (criar é livre
# para qualquer usuário logado — ex.: abrir um chamado de suporte).
COLECOES_SO_PLATAFORMA = {"chamados"}


def _exigir_pertencimento(
    db: Session, user: dict, rede: str, colecao: str, criando: bool = False
) -> None:
    if colecao in COLECOES_SO_PLATAFORMA:
        if not criando and not user.get("plataforma"):
            raise HTTPException(status_code=403, detail="Restrito à administração da plataforma.")
        return
    verificar_pertencimento_rede(db=db, user=user, rede_id=rede)


def _serializar_valor(v: Any) -> Any:
    if isinstance(v, uuid.UUID):
        return str(v)
    if isinstance(v, date | datetime):
        return v.isoformat()
    if isinstance(v, Decimal):
        return float(v)
    return v


def _serializar_linha(obj: Any) -> dict[str, Any]:
    out: dict[str, Any] = {}
    achatar = isinstance(obj, MODELOS_EXTRAS_ACHATADOS)
    if achatar and isinstance(getattr(obj, "dados_extras", None), dict):
        out.update(obj.dados_extras)
    for col in obj.__table__.columns:
        if achatar and col.name == "dados_extras":
            continue
        out[col.name] = _serializar_valor(getattr(obj, col.name))
    return out


_UUID_EXTRACT_RE = re.compile(
    r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
)
_PCD_VALIDOS = (
    "nao_declarado",
    "nao_possui",
    "fisica",
    "visual",
    "auditiva",
    "intelectual",
    "multipla",
)


def _extrair_uuid(valor: Any) -> uuid.UUID | None:
    if valor is None or valor == "":
        return None
    if isinstance(valor, uuid.UUID):
        return valor
    m = _UUID_EXTRACT_RE.search(str(valor).strip())
    if not m:
        return None
    try:
        return uuid.UUID(m.group(1))
    except ValueError:
        return None


def _converter_para_coluna(col: Any, valor: Any) -> Any:
    if valor is None or valor == "":
        return None
    tipo = col.type
    if isinstance(tipo, PG_UUID):
        return _extrair_uuid(valor)
    if isinstance(tipo, Boolean):
        if isinstance(valor, bool):
            return valor
        return str(valor).strip().lower() in ("true", "1", "sim", "yes", "s")
    if isinstance(tipo, Integer):
        try:
            return int(float(valor))
        except (TypeError, ValueError):
            return None
    if isinstance(tipo, Numeric):
        try:
            return Decimal(str(valor))
        except Exception:
            return None
    if isinstance(tipo, Date) and not isinstance(tipo, DateTime):
        if isinstance(valor, date):
            return valor
        s = str(valor).strip()[:10]
        try:
            return date.fromisoformat(s)
        except ValueError:
            return None
    return valor


def _aplicar_payload(obj: Any, modelo: type, dados: dict[str, Any]) -> None:
    colunas = {c.name: c for c in modelo.__table__.columns}
    extras: dict[str, Any] = {}
    for chave, valor in dados.items():
        if chave in ("id", "rede_id", "criado_em", "atualizado_em"):
            continue
        if chave in colunas:
            setattr(obj, chave, _converter_para_coluna(colunas[chave], valor))
        elif "dados_extras" in colunas:
            extras[chave] = valor
    if "dados_extras" in colunas and extras:
        atual = obj.dados_extras or {}
        if isinstance(atual, dict):
            atual = dict(atual)
            atual.update(extras)
            obj.dados_extras = atual
        else:
            obj.dados_extras = extras
    if "ano" in colunas and getattr(obj, "ano", None) is None:
        for campo_data in ("data_deposito", "data_inicio", "data", "data_publicacao"):
            if campo_data in colunas and getattr(obj, campo_data, None) is not None:
                obj.ano = getattr(obj, campo_data).year
                break
    if modelo is BeneficiarioRede:
        cpf_bruto = dados.get("cpf")
        if cpf_bruto is not None and str(cpf_bruto).strip():
            obj.cpf_hash = gerar_hash_cpf(str(cpf_bruto))
        obj.cpf = None
        if getattr(obj, "pcd", None) is not None:
            pcd_norm = str(obj.pcd).strip().lower()
            obj.pcd = pcd_norm if pcd_norm in _PCD_VALIDOS else "nao_declarado"


def _parse_uuid(doc_id: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(doc_id))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, str(doc_id))


def listar_relacional(
    rede: str,
    colecao: str,
    request: Request,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    modelo = _validar_colecao(colecao)
    _exigir_pertencimento(db, user, rede, colecao)
    q = db.query(modelo).filter(modelo.rede_id == rede)

    ies = request.query_params.get("ies")
    if ies and hasattr(modelo, "ies"):
        q = q.filter(modelo.ies == ies)
    elif ies and hasattr(modelo, "instituicao_id"):
        q = q.filter(modelo.instituicao_id == ies)
    elif ies and hasattr(modelo, "ies_emissora"):
        q = q.filter(modelo.ies_emissora == ies)

    tema_id = request.query_params.get("tema_id")
    if tema_id:
        if hasattr(modelo, "tema_id"):
            q = q.filter(modelo.tema_id == tema_id)
        elif hasattr(modelo, "tema"):
            q = q.filter(modelo.tema == tema_id)

    ano_raw = request.query_params.get("ano")
    if ano_raw:
        try:
            ano_int = int(ano_raw)
            if hasattr(modelo, "ano"):
                q = q.filter(modelo.ano == ano_int)
            elif hasattr(modelo, "ano_referencia"):
                q = q.filter(modelo.ano_referencia == ano_int)
        except ValueError:
            pass

    if hasattr(modelo, "criado_em"):
        q = q.order_by(modelo.criado_em.desc())

    return [_serializar_linha(row) for row in q.all()]


def obter_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    modelo = _validar_colecao(colecao)
    _exigir_pertencimento(db, user, rede, colecao)
    if colecao in DOC_UNICO_POR_REDE and doc_id == DOC_UNICO_POR_REDE[colecao]:
        # Documento único da rede (ex.: SWOT consolidado): o front pede por "rede".
        row = db.query(modelo).filter(modelo.rede_id == rede).first()
    else:
        uid = _parse_uuid(doc_id)
        row = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if not row:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    return _serializar_linha(row)


def criar_relacional(
    rede: str,
    colecao: str,
    dados: dict[str, Any] = Body(...),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    if colecao == "despesas":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Escrita de despesas migrada exclusivamente para POST /api/orcamento/{rede}/registrar-despesa (FIN-01).",
        )
    modelo = _validar_colecao(colecao)
    _exigir_pertencimento(db, user, rede, colecao, criando=True)
    schema_cls = SCHEMAS_RELACIONAIS.get(colecao)
    if schema_cls is not None:
        try:
            dados = schema_cls.model_validate(dados).model_dump(exclude_unset=True)
        except ValidationError as exc:
            raise HTTPException(status_code=422, detail=exc.errors()) from exc
    obj = modelo(id=uuid.uuid4(), rede_id=rede)
    _aplicar_payload(obj, modelo, dados)
    if colecao == "termos" and getattr(obj, "vigencia_fim", None) is None:
        _derivar_vigencia_fim_termo(db, rede, obj)
    # Garante campos NOT NULL com fallback seguro
    if hasattr(modelo, "titulo") and not getattr(obj, "titulo", None):
        obj.titulo = str(dados.get("nome") or dados.get("tipo") or "Registro").strip()
    if hasattr(modelo, "nome") and not getattr(obj, "nome", None):
        obj.nome = str(dados.get("titulo") or "Beneficiário").strip()
    db.add(obj)
    db.commit()
    db.refresh(obj)
    if colecao == "reunioes" and getattr(obj, "primeira_reuniao", False):
        try:
            from app.services import governanca_service

            governanca_service.sincronizar_marco_automatico(
                db=db,
                rede_id=rede,
                tipo_marco="ATA_INICIAL_60_DIAS",
                data_entrega=getattr(obj, "data", None),
                reuniao_id=obj.id,
            )
        except Exception:
            pass
    if colecao == "termos":
        _recalcular_prazos_da_rede(db, rede)
    depois = _serializar_linha(obj)
    dispatch(db, rede, colecao, str(obj.id), None, depois)
    return depois


def _recalcular_prazos_da_rede(db: Session, rede: str) -> None:
    """Termo salvo pode mudar a data-base: recalcula os marcos pendentes da rede."""
    try:
        from app.services import governanca_service

        governanca_service.recalcular_marcos_pendentes(db, rede)
    except Exception:
        db.rollback()


def _derivar_vigencia_fim_termo(db: Session, rede: str, obj: TermoOutorga) -> None:
    """DOC-07: Deriva vigencia_fim do termo a partir de painel_config ou bolsas_mobilidade."""
    tipo = getattr(obj, "tipo", "") or ""
    if tipo.startswith("adesao"):
        from app.models.rede import PainelConfig

        cfg = db.query(PainelConfig).filter(PainelConfig.rede_id == rede).first()
        if cfg and cfg.periodo_fim:
            obj.vigencia_fim = cfg.periodo_fim
    elif tipo.startswith("outorga_bolsista"):
        from app.models.mobilidade import BolsaMobilidade

        bolsa_id = getattr(obj, "bolsa_id", None) or _extrair_uuid(getattr(obj, "parte_id", None))
        if bolsa_id:
            bolsa = db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).first()
            if bolsa and bolsa.intersticio_fim:
                obj.vigencia_fim = bolsa.intersticio_fim


def atualizar_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    dados: dict[str, Any] = Body(...),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    if colecao == "despesas":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Escrita de despesas migrada exclusivamente para POST /api/orcamento/{rede}/registrar-despesa (FIN-01).",
        )
    modelo = _validar_colecao(colecao)
    _exigir_pertencimento(db, user, rede, colecao)
    schema_cls = SCHEMAS_RELACIONAIS.get(colecao)
    if schema_cls is not None:
        try:
            dados = schema_cls.model_validate(dados).model_dump(exclude_unset=True)
        except ValidationError as exc:
            raise HTTPException(status_code=422, detail=exc.errors()) from exc
    uid = _parse_uuid(doc_id)
    obj = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if obj:
        antes = _serializar_linha(obj)
    else:
        antes = None
        obj = modelo(id=uid, rede_id=rede)
        db.add(obj)
    _aplicar_payload(obj, modelo, dados)
    if colecao == "termos" and getattr(obj, "vigencia_fim", None) is None:
        _derivar_vigencia_fim_termo(db, rede, obj)
    db.commit()
    db.refresh(obj)
    if colecao == "reunioes" and getattr(obj, "primeira_reuniao", False):
        try:
            from app.services import governanca_service

            governanca_service.sincronizar_marco_automatico(
                db=db,
                rede_id=rede,
                tipo_marco="ATA_INICIAL_60_DIAS",
                data_entrega=getattr(obj, "data", None),
                reuniao_id=obj.id,
            )
        except Exception:
            pass
    if colecao == "termos":
        _recalcular_prazos_da_rede(db, rede)
    depois = _serializar_linha(obj)
    dispatch(db, rede, colecao, str(obj.id), antes, depois)
    return depois


def excluir_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
):
    modelo = _validar_colecao(colecao)
    _exigir_pertencimento(db, user, rede, colecao)
    uid = _parse_uuid(doc_id)
    obj = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    antes = _serializar_linha(obj)
    db.delete(obj)
    db.commit()
    if colecao == "termos":
        _recalcular_prazos_da_rede(db, rede)
    dispatch(db, rede, colecao, str(uid), antes, None)
    return {"ok": True, "id": str(uid)}


def _registrar_rotas_colecao(colecao_nome: str) -> None:
    """Registra rotas explícitas apenas para coleções migradas, evitando sombrear legacy_genericos."""
    dep_escrita = (
        obter_usuario_logado if colecao_nome in COLECOES_SO_PLATAFORMA else exigir_membro_da_rede
    )

    @router.get(f"/{{rede}}/{colecao_nome}")
    def _listar(
        rede: str,
        request: Request,
        user: dict = Depends(obter_usuario_logado),
        db: Session = Depends(get_db),
    ):
        return listar_relacional(rede=rede, colecao=colecao_nome, request=request, user=user, db=db)

    @router.get(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _obter(
        rede: str,
        doc_id: str,
        user: dict = Depends(obter_usuario_logado),
        db: Session = Depends(get_db),
    ):
        return obter_relacional(rede=rede, colecao=colecao_nome, doc_id=doc_id, user=user, db=db)

    @router.post(f"/{{rede}}/{colecao_nome}", status_code=status.HTTP_201_CREATED)
    def _criar(
        rede: str,
        dados: dict[str, Any] = Body(...),
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return criar_relacional(rede=rede, colecao=colecao_nome, dados=dados, user=user, db=db)

    @router.put(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _atualizar(
        rede: str,
        doc_id: str,
        dados: dict[str, Any] = Body(...),
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return atualizar_relacional(
            rede=rede, colecao=colecao_nome, doc_id=doc_id, dados=dados, user=user, db=db
        )

    @router.delete(f"/{{rede}}/{colecao_nome}/{{doc_id}}")
    def _excluir(
        rede: str,
        doc_id: str,
        user: dict = Depends(dep_escrita),
        db: Session = Depends(get_db),
    ):
        return excluir_relacional(rede=rede, colecao=colecao_nome, doc_id=doc_id, user=user, db=db)


for _colecao_relacional in MODELOS_RELACIONAIS:
    _registrar_rotas_colecao(_colecao_relacional)
