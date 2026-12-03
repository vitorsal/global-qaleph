# -*- coding: utf-8 -*-
"""
colecoes_relacionais_service.py — CRUD genérico das coleções relacionais (Onda 0).

Registro de coleções → models, regras de acesso por papel, serialização, aplicação de payload
e as operações listar/obter/criar/atualizar/excluir. O router
(`app/routers/colecoes_relacionais.py`) só registra as rotas e delega para cá.
"""

import json
import uuid
from collections.abc import Mapping
from typing import Any

from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Session

from app.core.events import dispatch
from app.core.security import (
    exigir_escopo_ies,
    gerar_hash_cpf,
    resolver_contexto_acesso,
    usuario_eh_plataforma,
    verificar_papeis,
    verificar_pertencimento_rede,
)
from app.db.session import serializar_valor
from app.models.acesso import Pedido
from app.models.arquivo import Arquivo
from app.models.conversao import converter_para_coluna, extrair_uuid
from app.models.onda0_entidades import (
    AcolhimentoIah,
    BeneficiarioRede,
    BolsaCota,
    ComunicacaoPpg,
    DespesaRede,
    DiagnosticoSwot,
    DocumentoRede,
    EditalInterno,
    JanelaIndicacao,
    PropriedadeIntelectual,
    RepasseRecurso,
    ReuniaoAnexo,
    ReuniaoRede,
    RiscoInstitucional,
    TermoOutorga,
)
from app.models.plataforma import Chamado, SolicitacaoComiteGestor
from app.schemas.colecoes_onda0 import SCHEMAS_RELACIONAIS
from app.services import inadimplencia_service, reserva_orcamentaria
from app.services.aprovacao_pedidos import validar_decisao_pedido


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
    "janelas_indicacao": JanelaIndicacao,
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

# Coleções restritas a Comitê Administrativo e Comitê Gestor para escrita.
COLECOES_GESTAO_ESCRITA = {
    "riscos",
    "reunioes",
    "termos",
    "repasses",
    "bolsas_cotas",
    "janelas_indicacao",
    "beneficiarios",
    "diagnostico_swot",
}

# Coleções operacionais nas quais Representante de Programa também escreve (na sua IES).
COLECOES_OPERACIONAL_IES = {
    "acolhimento_iah",
    "propriedade_intelectual",
    "documentos",
    "comunicacao_ppgs",
    "editais_internos",
}

CAMPOS_RESERVA_PEDIDO = ("orcamento_id", "valor_reservado")

# Envio e aprovação são "nova concessão" para a trava de inadimplência (4.4).
STATUS_CONCESSAO_PEDIDO = {"enviado", "em_analise", "aprovado"}


def _validar_comissao_do_edital(
    db: Session, rede: str, colecao: str, dados: dict[str, Any], doc_id: Any
) -> None:
    """Form. 5.2: comissão de avaliação sem conflito de interesses (Edital 17.6 / item 2.3)."""
    if colecao != "editais_internos" or dados.get("comissao_avaliacao") is None:
        return
    from app.services.conflito_interesse_service import validar_comissao_avaliacao

    dados["comissao_avaliacao"] = validar_comissao_avaliacao(
        db, rede, dados["comissao_avaliacao"], edital_id=doc_id, tema_id=dados.get("tema_id")
    )


def _exigir_adimplencia_no_pedido(db: Session, rede: str, obj: Any, status_anterior: Any) -> None:
    novo = str(getattr(obj, "status", "") or "").strip().lower()
    if novo not in STATUS_CONCESSAO_PEDIDO or novo == str(status_anterior or "").strip().lower():
        return
    inadimplencia_service.exigir_adimplencia(
        db,
        rede,
        emails=(obj.solicitante_email, obj.beneficiario_email),
        beneficiario_ids=(obj.beneficiario_id,),
        excluir_pedido_id=obj.id,
        acao="o envio ou a aprovação de novo pedido",
    )

STATUS_DECISAO_PEDIDO = {
    "aprovado",
    "rejeitado",
    "devolvido",
    "prest_aprovada",
    "prest_pendencia",
    "em_execucao",
    "executado",
}


def _exigir_pertencimento(
    db: Session,
    user: dict,
    rede: str,
    colecao: str,
    criando: bool = False,
    escrevendo: bool = False,
) -> dict[str, Any]:
    if colecao in COLECOES_SO_PLATAFORMA:
        if not criando and not usuario_eh_plataforma(user):
            raise HTTPException(status_code=403, detail="Restrito à administração da plataforma.")
        return {
            "plataforma": usuario_eh_plataforma(user),
            "papel": "plataforma" if usuario_eh_plataforma(user) else None,
        }

    if colecao == "solicitacoes_comite_gestor":
        if criando:
            return {"plataforma": usuario_eh_plataforma(user), "papel": None}
        return verificar_papeis(db, user, rede, ("comite_administrativo", "comite_gestor"))

    verificar_pertencimento_rede(db=db, user=user, rede_id=rede)
    if usuario_eh_plataforma(user):
        return resolver_contexto_acesso(db, user, rede)

    if escrevendo:
        if colecao == "pedidos":
            return verificar_papeis(
                db,
                user,
                rede,
                (
                    "comite_administrativo",
                    "comite_gestor",
                    "coord_tema",
                    "representante_programa",
                    "beneficiario",
                ),
            )
        if colecao == "reunioes":
            return verificar_papeis(
                db, user, rede, ("comite_administrativo", "comite_gestor", "coord_tema")
            )
        if colecao in COLECOES_GESTAO_ESCRITA:
            return verificar_papeis(db, user, rede, ("comite_administrativo", "comite_gestor"))
        if colecao in COLECOES_OPERACIONAL_IES:
            return verificar_papeis(
                db,
                user,
                rede,
                ("comite_administrativo", "comite_gestor", "coord_tema", "representante_programa"),
            )

    ctx = resolver_contexto_acesso(db, user, rede)
    if colecao == "pedidos" and ctx.get("papel") == "responsavel_plano_acao":
        raise HTTPException(
            status_code=403,
            detail="Responsável pelo Plano de Ação não possui acesso a pedidos financeiros.",
        )
    if colecao in ("beneficiarios", "repasses") and ctx.get("papel") in (
        "beneficiario",
        "responsavel_plano_acao",
    ):
        raise HTTPException(
            status_code=403,
            detail="Seu perfil não possui acesso a esta coleção.",
        )
    return ctx


def _pedido_pertence_ao_usuario(obj_ou_dict: Any, email_u: str) -> bool:
    if not email_u:
        return False
    email_low = email_u.strip().lower()
    if isinstance(obj_ou_dict, dict):
        extras = obj_ou_dict
    else:
        extras = getattr(obj_ou_dict, "dados_extras", None) or {}
    candidatos = [
        extras.get("criadoPor") if isinstance(extras, dict) else None,
        extras.get("criado_por") if isinstance(extras, dict) else None,
        extras.get("beneficiario_email") if isinstance(extras, dict) else None,
        extras.get("solicitante_email") if isinstance(extras, dict) else None,
        extras.get("email") if isinstance(extras, dict) else None,
    ]
    return any(str(c or "").strip().lower() == email_low for c in candidatos)


def _serializar_linha(obj: Any) -> dict[str, Any]:
    out: dict[str, Any] = {}
    achatar = isinstance(obj, MODELOS_EXTRAS_ACHATADOS)
    if achatar and isinstance(getattr(obj, "dados_extras", None), dict):
        out.update(obj.dados_extras)
    for col in obj.__table__.columns:
        if achatar and col.name == "dados_extras":
            continue
        out[col.name] = serializar_valor(getattr(obj, col.name))
    return out


_PCD_VALIDOS = (
    "nao_declarado",
    "nao_possui",
    "fisica",
    "visual",
    "auditiva",
    "intelectual",
    "multipla",
)


def _aplicar_payload(
    obj: Any, modelo: type, dados: dict[str, Any], *, db: Session | None = None
) -> None:
    colunas = {c.name: c for c in modelo.__table__.columns}
    extras: dict[str, Any] = {}
    rede_ref = getattr(obj, "rede_id", None)
    for chave, valor in dados.items():
        if chave in ("id", "rede_id", "criado_em", "atualizado_em"):
            continue
        if (
            chave == "tema_id"
            and chave in colunas
            and isinstance(colunas[chave].type, PG_UUID)
            and db is not None
            and rede_ref
        ):
            from app.services.filtros_service import resolver_tema_id

            setattr(
                obj,
                chave,
                resolver_tema_id(db, rede_ref, valor, obrigatorio=not colunas[chave].nullable),
            )
            continue
        if chave in colunas:
            setattr(obj, chave, converter_para_coluna(colunas[chave], valor))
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
        for campo_data in (
            "data_repasse",
            "data_deposito",
            "data_inicio",
            "data",
            "data_publicacao",
        ):
            if campo_data in colunas and getattr(obj, campo_data, None) is not None:
                ano_derivado = getattr(obj, campo_data).year
                if campo_data != "data_repasse" or 2026 <= ano_derivado <= 2029:
                    obj.ano = ano_derivado
                break
    if modelo is BeneficiarioRede:
        cpf_bruto = dados.get("cpf")
        if cpf_bruto is not None and str(cpf_bruto).strip():
            obj.cpf_hash = gerar_hash_cpf(str(cpf_bruto))
        if getattr(obj, "pcd", None) is not None:
            pcd_norm = str(obj.pcd).strip().lower()
            obj.pcd = pcd_norm if pcd_norm in _PCD_VALIDOS else "nao_declarado"


def _campos_obrigatorios_ausentes(obj: Any, modelo: type) -> list[str]:
    """Colunas NOT NULL sem default (Python ou servidor) que continuam vazias no objeto."""
    faltando = []
    for col in modelo.__table__.columns:
        if col.nullable or col.primary_key or col.computed is not None:
            continue
        if col.default is not None or col.server_default is not None:
            continue
        if getattr(obj, col.key, None) is None:
            faltando.append(col.key)
    return faltando


def _exigir_campos_obrigatorios(obj: Any, modelo: type) -> None:
    """422 antes do flush, em vez do 500 do NOT NULL do banco (IntegrityError)."""
    faltando = _campos_obrigatorios_ausentes(obj, modelo)
    if faltando:
        raise HTTPException(
            status_code=422,
            detail=[
                {
                    "type": "missing",
                    "loc": ["body", campo],
                    "msg": f"Campo obrigatório: {campo}.",
                }
                for campo in faltando
            ],
        )


def _parse_uuid(doc_id: str) -> uuid.UUID:
    try:
        return uuid.UUID(str(doc_id))
    except ValueError:
        return uuid.uuid5(uuid.NAMESPACE_DNS, str(doc_id))


def _validar_escopo_reuniao_coord_tema(
    db: Session,
    rede: str,
    ctx: dict[str, Any],
    dados: dict[str, Any] | None = None,
    atual: ReuniaoRede | None = None,
) -> None:
    """Restringe Coordenação de Tema a reuniões/checkpoints do próprio Tema."""
    if ctx.get("plataforma") or ctx.get("papel") != "coord_tema":
        return

    tema_ctx = str(ctx.get("tema_id") or "").strip()
    if atual is not None:
        inst_atual = getattr(atual, "instancia", None)
        tipo_atual = getattr(atual, "tipo_reuniao", None)
        if inst_atual != "coordenacao_tema" and tipo_atual != "checkpoint_trimestral_tema":
            raise HTTPException(
                status_code=403,
                detail="Coordenação de Tema só pode gerenciar reuniões ou checkpoints de Tema.",
            )
        if tema_ctx and str(getattr(atual, "tema_id", "") or "") != tema_ctx:
            raise HTTPException(
                status_code=403,
                detail="Coordenação de Tema só pode operar reuniões do próprio Tema.",
            )

    if dados is None:
        return

    inst_nova = dados.get("instancia")
    if atual is None and not inst_nova:
        dados["instancia"] = "coordenacao_tema"
    elif inst_nova and inst_nova != "coordenacao_tema":
        raise HTTPException(
            status_code=403,
            detail="Coordenação de Tema só pode registrar reuniões na instância 'coordenacao_tema'.",
        )

    tipo_novo = dados.get("tipo_reuniao")
    if tipo_novo and tipo_novo not in ("checkpoint_trimestral_tema", "ordinaria", "extraordinaria"):
        raise HTTPException(
            status_code=403,
            detail="Coordenação de Tema só pode registrar reuniões ordinárias, extraordinárias ou checkpoints do Tema.",
        )

    if tema_ctx:
        if atual is None and not dados.get("tema_id"):
            dados["tema_id"] = tema_ctx
        elif dados.get("tema_id"):
            from app.services.filtros_service import resolver_tema_id

            tid = resolver_tema_id(db, rede, dados["tema_id"], obrigatorio=False)
            if str(tid or "") != tema_ctx:
                raise HTTPException(
                    status_code=403,
                    detail="Coordenação de Tema só pode operar reuniões do próprio Tema.",
                )


def _sincronizar_anexos_reuniao(
    db: Session,
    rede: str,
    reuniao: ReuniaoRede,
    anexos_raw: list[Any] | None,
) -> None:
    """Sincroniza `reuniao_anexos` e mantém `arquivo_id` alinhado quando aplicável."""
    if anexos_raw is None:
        return

    itens_norm: list[tuple[uuid.UUID, str, str | None]] = []
    vistos: set[tuple[uuid.UUID, str]] = set()
    for item in anexos_raw:
        if isinstance(item, dict):
            arq_id = extrair_uuid(item.get("arquivo_id"))
            tipo_anexo = str(item.get("tipo_anexo") or "outro").strip() or "outro"
            descricao = str(item.get("descricao") or "").strip()[:255] or None
        else:
            arq_id = extrair_uuid(item)
            tipo_anexo = "outro"
            descricao = None
        if not arq_id:
            continue
        chave = (arq_id, tipo_anexo)
        if chave in vistos:
            continue
        vistos.add(chave)
        itens_norm.append((arq_id, tipo_anexo, descricao))

    ids_unicos = {arq_id for arq_id, _, _ in itens_norm}
    if ids_unicos:
        encontrados = {
            row[0] for row in db.query(Arquivo.id).filter(Arquivo.id.in_(list(ids_unicos))).all()
        }
        faltantes = ids_unicos - encontrados
        if faltantes:
            raise HTTPException(
                status_code=422,
                detail="Um ou mais arquivos informados em 'anexos' não foram encontrados.",
            )

    db.query(ReuniaoAnexo).filter(ReuniaoAnexo.reuniao_id == reuniao.id).delete(
        synchronize_session=False
    )
    ata_principal: uuid.UUID | None = None
    for arq_id, tipo_anexo, descricao in itens_norm:
        db.add(
            ReuniaoAnexo(
                id=uuid.uuid4(),
                rede_id=rede,
                reuniao_id=reuniao.id,
                arquivo_id=arq_id,
                tipo_anexo=tipo_anexo,
                descricao=descricao,
            )
        )
        if tipo_anexo == "ata_assinada" and ata_principal is None:
            ata_principal = arq_id

    if reuniao.arquivo_id is None and ata_principal is not None:
        reuniao.arquivo_id = ata_principal


def _enriquecer_reunioes(
    db: Session,
    rede: str,
    linhas: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Adiciona lista de anexos, metadados de arquivo, `tema_nome` e `tem_comprovantes`."""
    if not linhas:
        return linhas

    from app.services.filtros_service import mapa_temas_rede, parse_uuid

    reuniao_ids = [extrair_uuid(linha.get("id")) for linha in linhas]
    reuniao_ids = [rid for rid in reuniao_ids if rid is not None]
    por_reuniao: dict[str, list[dict[str, Any]]] = {}
    if reuniao_ids:
        rows = (
            db.query(ReuniaoAnexo, Arquivo)
            .outerjoin(Arquivo, ReuniaoAnexo.arquivo_id == Arquivo.id)
            .filter(ReuniaoAnexo.reuniao_id.in_(reuniao_ids))
            .order_by(ReuniaoAnexo.criado_em.asc())
            .all()
        )
        for anexo, arq in rows:
            rid_str = str(anexo.reuniao_id)
            arq_id_str = str(anexo.arquivo_id)
            por_reuniao.setdefault(rid_str, []).append(
                {
                    "id": str(anexo.id),
                    "arquivo_id": arq_id_str,
                    "tipo_anexo": anexo.tipo_anexo,
                    "descricao": anexo.descricao,
                    "nome_original": arq.nome_original if arq else None,
                    "mime_type": arq.mime_type if arq else None,
                    "tamanho_bytes": arq.tamanho_bytes if arq else None,
                    "url": f"/api/files/{arq_id_str}",
                }
            )

    mapa_temas = mapa_temas_rede(db, rede)
    for linha in linhas:
        rid_str = str(linha.get("id") or "")
        anexos = por_reuniao.get(rid_str, [])
        linha["anexos"] = anexos
        arq_principal = linha.get("arquivo_id")
        ids_contados = {a["arquivo_id"] for a in anexos}
        if arq_principal:
            ids_contados.add(str(arq_principal))
        linha["total_anexos"] = len(ids_contados)
        linha["tem_comprovantes"] = bool(arq_principal or anexos)
        tid = parse_uuid(linha.get("tema_id"))
        if tid and tid in mapa_temas:
            linha.setdefault("tema_nome", mapa_temas[tid])
    return linhas


def listar_relacional(
    rede: str,
    colecao: str,
    query_params: Mapping[str, str],
    user: dict,
    db: Session,
):
    modelo = _validar_colecao(colecao)
    ctx = _exigir_pertencimento(db, user, rede, colecao)
    q = db.query(modelo).filter(modelo.rede_id == rede)

    ies = query_params.get("ies")
    if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
        ies = exigir_escopo_ies(ctx, ies)
    if colecao == "beneficiarios":
        from app.services.beneficiarios_service import filtrar_escopo_leitura_beneficiarios

        q = filtrar_escopo_leitura_beneficiarios(db, rede, ctx, q)
    if ies and hasattr(modelo, "ies"):
        q = q.filter(modelo.ies == ies)
    elif ies and hasattr(modelo, "instituicao_id"):
        q = q.filter(modelo.instituicao_id == ies)
    elif ies and hasattr(modelo, "ies_emissora"):
        q = q.filter(modelo.ies_emissora == ies)

    tema_id = query_params.get("tema_id")
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede, tema_id)
        if hasattr(modelo, "tema_id"):
            if not tema_obj:
                return []
            q = q.filter(modelo.tema_id == tema_obj.id)
        elif hasattr(modelo, "tema"):
            q = q.filter(modelo.tema == (tema_obj.nome if tema_obj else tema_id))

    ano_raw = query_params.get("ano")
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

    linhas = [_serializar_linha(row) for row in q.all()]
    if hasattr(modelo, "tema_id"):
        from app.services.filtros_service import mapa_temas_rede, parse_uuid

        mapa_temas = mapa_temas_rede(db, rede)
        for linha in linhas:
            tid = parse_uuid(linha.get("tema_id"))
            if tid and tid in mapa_temas:
                linha.setdefault("tema_nome", mapa_temas[tid])
    if colecao == "reunioes":
        linhas = _enriquecer_reunioes(db, rede, linhas)
    if colecao == "beneficiarios":
        from app.services.beneficiarios_service import enriquecer_beneficiarios

        linhas = enriquecer_beneficiarios(db, rede, linhas)
        from app.services.beneficiarios_service import mascarar_dados_sensiveis

        linhas = mascarar_dados_sensiveis(ctx, linhas)
    if colecao == "pedidos" and ctx.get("papel") == "beneficiario":
        email_u = ctx.get("email") or ""
        linhas = [linha for linha in linhas if _pedido_pertence_ao_usuario(linha, email_u)]
    return linhas


def obter_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict,
    db: Session,
):
    modelo = _validar_colecao(colecao)
    ctx = _exigir_pertencimento(db, user, rede, colecao)
    if colecao in DOC_UNICO_POR_REDE and doc_id == DOC_UNICO_POR_REDE[colecao]:
        # Documento único da rede (ex.: SWOT consolidado): o front pede por "rede".
        row = db.query(modelo).filter(modelo.rede_id == rede).first()
    else:
        uid = _parse_uuid(doc_id)
        row = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if not row:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    item = _serializar_linha(row)
    if colecao == "reunioes":
        item = _enriquecer_reunioes(db, rede, [item])[0]
    if colecao == "beneficiarios":
        from app.services.beneficiarios_service import enriquecer_beneficiarios

        item = enriquecer_beneficiarios(db, rede, [item])[0]
        from app.services.beneficiarios_service import (
            filtrar_escopo_leitura_beneficiarios,
            mascarar_dados_sensiveis,
        )

        if (
            filtrar_escopo_leitura_beneficiarios(db, rede, ctx, db.query(modelo))
            .filter(modelo.id == row.id)
            .first()
            is None
        ):
            raise HTTPException(
                status_code=403, detail="Beneficiário fora do seu escopo de IES/Tema."
            )
        item = mascarar_dados_sensiveis(ctx, [item])[0]
    if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
        ies_item = item.get("ies") or item.get("instituicao_id") or item.get("ies_emissora")
        if ies_item:
            exigir_escopo_ies(ctx, str(ies_item))
    if (
        colecao == "pedidos"
        and ctx.get("papel") == "beneficiario"
        and not _pedido_pertence_ao_usuario(item, ctx.get("email") or "")
    ):
        raise HTTPException(status_code=403, detail="Acesso restrito aos próprios pedidos.")
    return item


def criar_relacional(
    rede: str,
    colecao: str,
    dados: dict[str, Any],
    user: dict,
    db: Session,
):
    if colecao == "despesas":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Escrita de despesas migrada exclusivamente para POST /api/orcamento/{rede}/registrar-despesa (FIN-01).",
        )
    modelo = _validar_colecao(colecao)
    ctx = _exigir_pertencimento(db, user, rede, colecao, criando=True, escrevendo=True)
    if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
        ies_payload = dados.get("ies") or dados.get("instituicao_id") or dados.get("ies_emissora")
        ies_efetiva = exigir_escopo_ies(ctx, str(ies_payload) if ies_payload else None)
        if ies_efetiva:
            if hasattr(modelo, "ies") and not dados.get("ies"):
                dados["ies"] = ies_efetiva
            elif hasattr(modelo, "instituicao_id") and not dados.get("instituicao_id"):
                dados["instituicao_id"] = ies_efetiva
    if colecao == "pedidos":
        # Reserva orçamentária é mantida pelo fluxo de decisão, nunca pelo formulário.
        for campo in CAMPOS_RESERVA_PEDIDO:
            dados.pop(campo, None)
        email_u = str(user.get("email") or ctx.get("email") or "").strip().lower()
        nome_u = str(user.get("nome") or ctx.get("nome") or "").strip()
        uid_u = str(
            ctx.get("usuario_id")
            or user.get("usuario_id")
            or user.get("uid")
            or user.get("sub")
            or ""
        ).strip()
        if email_u and not dados.get("solicitante_email"):
            dados["solicitante_email"] = email_u
        if nome_u and not dados.get("solicitante_nome"):
            dados["solicitante_nome"] = nome_u
        if uid_u and not dados.get("solicitante_uid"):
            dados["solicitante_uid"] = uid_u
        if str(dados.get("status") or "").strip().lower() in STATUS_DECISAO_PEDIDO:
            validar_decisao_pedido(db, rede, ctx, user, dados)
        if ctx.get("papel") == "beneficiario" and ctx.get("email"):
            dados.setdefault("criadoPor", ctx["email"])
    silenciar = bool(dados.get("silenciar_notificacoes"))
    schema_cls = SCHEMAS_RELACIONAIS.get(colecao)
    if schema_cls is not None:
        try:
            dados = schema_cls.model_validate(dados).model_dump(exclude_unset=True)
        except ValidationError as exc:
            raise HTTPException(status_code=422, detail=json.loads(exc.json())) from exc
    if colecao == "reunioes":
        _validar_escopo_reuniao_coord_tema(db, rede, ctx, dados=dados)
    _validar_comissao_do_edital(db, rede, colecao, dados, None)
    anexos_reuniao = dados.pop("anexos", None) if colecao == "reunioes" else None
    obj = modelo(id=uuid.uuid4(), rede_id=rede)
    _aplicar_payload(obj, modelo, dados, db=db)
    if colecao == "termos" and getattr(obj, "vigencia_fim", None) is None:
        _derivar_vigencia_fim_termo(db, rede, obj)
    # Garante campos NOT NULL com fallback seguro
    if hasattr(modelo, "titulo") and not getattr(obj, "titulo", None):
        obj.titulo = str(dados.get("nome") or dados.get("tipo") or "Registro").strip()
    if hasattr(modelo, "nome") and not getattr(obj, "nome", None):
        obj.nome = str(dados.get("titulo") or "Beneficiário").strip()
    _exigir_campos_obrigatorios(obj, modelo)
    db.add(obj)
    if colecao == "pedidos":
        db.flush()
        try:
            _exigir_adimplencia_no_pedido(db, rede, obj, None)
            reserva_orcamentaria.aplicar_transicao(db, rede, obj, None)
        except HTTPException:
            db.rollback()
            raise
    if colecao == "reunioes" and anexos_reuniao is not None:
        db.flush()
        _sincronizar_anexos_reuniao(db, rede, obj, anexos_reuniao)
    db.commit()
    db.refresh(obj)
    if (
        colecao == "reunioes"
        and getattr(obj, "primeira_reuniao", False)
        and getattr(obj, "tipo_reuniao", None)
        not in ("checkpoint_semestral", "checkpoint_trimestral_tema")
    ):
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
    if colecao == "reunioes":
        depois = _enriquecer_reunioes(db, rede, [depois])[0]
    depois_hook = {**depois, "silenciar_notificacoes": True} if silenciar else depois
    dispatch(db, rede, colecao, str(obj.id), None, depois_hook)
    if colecao == "pedidos":
        db.expire(obj)
        db.refresh(obj)
        depois = _serializar_linha(obj)
    return depois


def _recalcular_prazos_da_rede(db: Session, rede: str) -> None:
    """Termo salvo pode mudar a data-base: recalcula os marcos pendentes da rede."""
    try:
        from app.services import governanca_service

        governanca_service.recalcular_marcos_pendentes(db, rede)
    except Exception:
        db.rollback()


def _derivar_vigencia_fim_termo(db: Session, rede: str, obj: TermoOutorga) -> None:
    """DOC-07: Deriva vigencia_fim do termo a partir de `redes` ou bolsas_mobilidade."""
    tipo = getattr(obj, "tipo", "") or ""
    if tipo.startswith("adesao"):
        from app.models.rede import Rede

        cfg = db.query(Rede).filter(Rede.id == rede).first()
        if cfg and cfg.periodo_fim:
            obj.vigencia_fim = cfg.periodo_fim
    elif tipo.startswith("outorga_bolsista"):
        from app.models.mobilidade import BolsaMobilidade

        bolsa_id = getattr(obj, "bolsa_id", None) or extrair_uuid(getattr(obj, "parte_id", None))
        if bolsa_id:
            bolsa = db.query(BolsaMobilidade).filter(BolsaMobilidade.id == bolsa_id).first()
            if bolsa and bolsa.intersticio_fim:
                obj.vigencia_fim = bolsa.intersticio_fim


def atualizar_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    dados: dict[str, Any],
    user: dict,
    db: Session,
):
    if colecao == "despesas":
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Escrita de despesas migrada exclusivamente para POST /api/orcamento/{rede}/registrar-despesa (FIN-01).",
        )
    modelo = _validar_colecao(colecao)
    ctx = _exigir_pertencimento(db, user, rede, colecao, escrevendo=True)
    if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
        ies_payload = dados.get("ies") or dados.get("instituicao_id") or dados.get("ies_emissora")
        if ies_payload:
            exigir_escopo_ies(ctx, str(ies_payload))
    if colecao == "pedidos":
        for campo in CAMPOS_RESERVA_PEDIDO:
            dados.pop(campo, None)
    if (
        colecao == "pedidos"
        and str(dados.get("status") or "").strip().lower() in STATUS_DECISAO_PEDIDO
    ):
        _pedido_atual = (
            db.query(modelo)
            .filter(modelo.rede_id == rede, modelo.id == _parse_uuid(doc_id))
            .first()
        )
        validar_decisao_pedido(db, rede, ctx, user, dados, _pedido_atual)
    silenciar = bool(dados.get("silenciar_notificacoes"))
    schema_cls = SCHEMAS_RELACIONAIS.get(colecao)
    if schema_cls is not None:
        try:
            dados = schema_cls.model_validate(dados).model_dump(exclude_unset=True)
        except ValidationError as exc:
            raise HTTPException(status_code=422, detail=json.loads(exc.json())) from exc
    _validar_comissao_do_edital(db, rede, colecao, dados, doc_id)
    anexos_reuniao = dados.pop("anexos", None) if colecao == "reunioes" else None
    uid = _parse_uuid(doc_id)
    obj = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if obj:
        if colecao == "reunioes":
            _validar_escopo_reuniao_coord_tema(db, rede, ctx, dados=dados, atual=obj)
        if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
            ies_atual = (
                getattr(obj, "ies", None)
                or getattr(obj, "instituicao_id", None)
                or getattr(obj, "ies_emissora", None)
            )
            if ies_atual:
                exigir_escopo_ies(ctx, str(ies_atual))
        if (
            colecao == "pedidos"
            and ctx.get("papel") == "beneficiario"
            and not _pedido_pertence_ao_usuario(obj, ctx.get("email") or "")
        ):
            raise HTTPException(status_code=403, detail="Acesso restrito aos próprios pedidos.")
        antes = _serializar_linha(obj)
        if colecao == "reunioes":
            antes = _enriquecer_reunioes(db, rede, [antes])[0]
    else:
        if colecao == "reunioes":
            _validar_escopo_reuniao_coord_tema(db, rede, ctx, dados=dados)
        antes = None
        # Upsert intencional: o form-cadastro deriva o id de uma chave natural
        # (`idDaChave`) e grava com PUT. O objeto só entra na sessão depois de validado,
        # para o autoflush das consultas abaixo não estourar o NOT NULL do banco.
        obj = modelo(id=uid, rede_id=rede)
    with db.no_autoflush:
        _aplicar_payload(obj, modelo, dados, db=db)
        if colecao == "termos" and getattr(obj, "vigencia_fim", None) is None:
            _derivar_vigencia_fim_termo(db, rede, obj)
        _exigir_campos_obrigatorios(obj, modelo)
    if antes is None:
        db.add(obj)
    if colecao == "pedidos":
        db.flush()
        try:
            status_anterior = (antes or {}).get("status") if antes else None
            _exigir_adimplencia_no_pedido(db, rede, obj, status_anterior)
            reserva_orcamentaria.aplicar_transicao(db, rede, obj, status_anterior)
        except HTTPException:
            db.rollback()
            raise
    if colecao == "reunioes" and anexos_reuniao is not None:
        db.flush()
        _sincronizar_anexos_reuniao(db, rede, obj, anexos_reuniao)
    db.commit()
    db.refresh(obj)
    if (
        colecao == "reunioes"
        and getattr(obj, "primeira_reuniao", False)
        and getattr(obj, "tipo_reuniao", None)
        not in ("checkpoint_semestral", "checkpoint_trimestral_tema")
    ):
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
    if colecao == "reunioes":
        depois = _enriquecer_reunioes(db, rede, [depois])[0]
    depois_hook = {**depois, "silenciar_notificacoes": True} if silenciar else depois
    dispatch(db, rede, colecao, str(obj.id), antes, depois_hook)
    if colecao == "pedidos":
        db.expire(obj)
        db.refresh(obj)
        depois = _serializar_linha(obj)
    return depois


def excluir_relacional(
    rede: str,
    colecao: str,
    doc_id: str,
    user: dict,
    db: Session,
):
    modelo = _validar_colecao(colecao)
    ctx = _exigir_pertencimento(db, user, rede, colecao, escrevendo=True)
    uid = _parse_uuid(doc_id)
    obj = db.query(modelo).filter(modelo.rede_id == rede, modelo.id == uid).first()
    if not obj:
        raise HTTPException(status_code=404, detail="Registro não encontrado.")
    if colecao == "reunioes":
        _validar_escopo_reuniao_coord_tema(db, rede, ctx, atual=obj)
    if ctx.get("papel") == "representante_programa" and ctx.get("ies_origem"):
        ies_atual = (
            getattr(obj, "ies", None)
            or getattr(obj, "instituicao_id", None)
            or getattr(obj, "ies_emissora", None)
        )
        if ies_atual:
            exigir_escopo_ies(ctx, str(ies_atual))
    if colecao == "pedidos" and ctx.get("papel") == "beneficiario":
        if not _pedido_pertence_ao_usuario(obj, ctx.get("email") or ""):
            raise HTTPException(status_code=403, detail="Acesso restrito aos próprios pedidos.")
        if getattr(obj, "status", "rascunho") != "rascunho":
            raise HTTPException(
                status_code=403, detail="Beneficiário só pode excluir pedidos em rascunho."
            )
    antes = _serializar_linha(obj)
    db.delete(obj)
    db.commit()
    if colecao == "termos":
        _recalcular_prazos_da_rede(db, rede)
    dispatch(db, rede, colecao, str(uid), antes, None)
    return {"ok": True, "id": str(uid)}
