# -*- coding: utf-8 -*-
"""
functions.py — Router de compatibilidade com as 22 Cloud Functions Callables.

Permite que chamadas legadas vindas de window.CGT_CALL (callables.js) que requisitam
POST /api/functions/{nome} sejam processadas pelos serviços correspondentes da arquitetura
modular em app/services.
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import obter_usuario_opcional
from app.schemas.diagnostico import DiagnosticoIesCreate, SemearGovernancaPayload
from app.schemas.membros import (
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    SolicitarComiteGestorPayload,
)
from app.schemas.orcamento import OrcamentoCreate
from app.schemas.redes import CriarRedePayload, DefinirVigenciaPayload
from app.services import (
    auth_service,
    diagnostico_service,
    indicadores_service,
    membros_service,
    orcamento_service,
    redes_service,
    relatorios_service,
)


router = APIRouter(prefix="/api/functions", tags=["Cloud Functions (Compatibilidade Callables)"])


@router.post("/{nome}", summary="Executa uma Cloud Function legada por nome")
def executar_function(
    nome: str,
    payload: dict[str, Any] = None,
    user: dict = Depends(obter_usuario_opcional),
    db: Session = Depends(get_db),
):
    """
    Roteia a requisição POST /api/functions/{nome} para a regra de negócio equivalente.
    """
    payload = payload or {}

    # Endpoints públicos (não exigem autenticação prévia)
    if nome == "solicitarComiteGestor":
        resultado = membros_service.solicitar_comite_gestor(
            db=db,
            dados=SolicitarComiteGestorPayload(**payload),
        )
        return {"ok": True, "dados": resultado}

    # Demais funções exigem usuário autenticado
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autenticação necessária para executar esta função.",
        )

    # 1. Governança de Redes e Plataforma
    if nome == "criarRede":
        resultado = redes_service.criar_rede(
            db=db,
            dados=CriarRedePayload(**payload),
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "minhasRedes":
        resultado = auth_service.listar_minhas_redes(user=user, db=db)
        return {"ok": True, "dados": resultado.get("redes", [])}

    if nome == "definirVigencia":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        vig_dados = payload.get("vigencia") or {}
        resultado = redes_service.definir_vigencia(
            db=db,
            rede_id=rede,
            dados=DefinirVigenciaPayload(vigencia=vig_dados),
            user=user,
        )
        return {"ok": True, "dados": resultado}

    # 2. Gestão de Membros e LGPD
    if nome == "cadastrarMembro":
        resultado = membros_service.cadastrar_membro(
            db=db,
            dados=CadastrarMembroPayload(**payload),
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "alterarMembro":
        resultado = membros_service.alterar_membro(
            db=db,
            dados=AlterarMembroPayload(**payload),
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "desativarMembro":
        resultado = membros_service.desativar_membro(
            db=db,
            dados=DesativarMembroPayload(**payload),
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "reenviarConvite":
        rede = payload.get("rede")
        email = (payload.get("email") or payload.get("uid") or "").strip().lower()
        if not rede or not email:
            raise HTTPException(400, "rede e email são obrigatórios.")
        resultado = membros_service.reenviar_convite(
            db=db,
            rede=rede,
            email=email,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "descartarSolicitacaoComiteGestor":
        rede = payload.get("rede")
        solic_id = payload.get("id")
        if not rede or not solic_id:
            raise HTTPException(400, "rede e id são obrigatórios.")
        resultado = membros_service.descartar_solicitacao_comite_gestor(
            db=db,
            rede=rede,
            solic_id=solic_id,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "hashCpf":
        cpf = str(payload.get("cpf", ""))
        resultado = membros_service.hash_cpf(cpf=cpf, user=user)
        return {"ok": True, "dados": resultado}

    # 3. Execução Financeira
    if nome == "registrarOrcamento":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = orcamento_service.criar_orcamento(
            db=db,
            rede_id=rede,
            dados=OrcamentoCreate(**payload),
            user=user,
        )
        return {
            "ok": True,
            "dados": {
                "orcamento_id": resultado.id,
                "id": resultado.id,
                "rede_id": resultado.rede_id,
                "exercicio": resultado.exercicio,
                "ano_exercicio": resultado.ano_exercicio,
                "rubrica": resultado.rubrica,
                "fonte": resultado.fonte,
                "fonte_nome": resultado.fonte_nome,
                "aprovado": float(resultado.aprovado or 0),
                "executado": float(resultado.executado or 0),
                "solicitado": float(resultado.solicitado or 0),
                "valor_empenhado": float(resultado.valor_empenhado or 0),
                "nivel": resultado.nivel,
                "tema": resultado.tema,
                "ies": resultado.ies,
                "escopo": resultado.escopo,
                "nome": resultado.nome,
            },
        }

    if nome == "registrarRepasse":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = orcamento_service.registrar_repasse(
            db=db,
            rede=rede,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "registrarDespesa":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = orcamento_service.registrar_despesa(
            db=db,
            rede=rede,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "corrigirLancamento":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = orcamento_service.corrigir_lancamento(
            db=db,
            rede=rede,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    # 4. Prestação de Contas e Relatórios
    if nome == "gerarCronogramaRelatorios":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = relatorios_service.gerar_cronograma_relatorios(
            db=db,
            rede=rede,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "registrarEnvioRelatorio":
        rede = payload.get("rede") or payload.get("rede_id")
        rel_id = payload.get("relatorio_id") or payload.get("id")
        if not rede or not rel_id:
            raise HTTPException(400, "rede e relatorio_id são obrigatórios.")
        resultado = relatorios_service.registrar_envio_relatorio(
            db=db,
            rede=rede,
            rel_id=rel_id,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "registrarParecerRelatorio":
        rede = payload.get("rede") or payload.get("rede_id")
        rel_id = payload.get("relatorio_id") or payload.get("id")
        if not rede or not rel_id:
            raise HTTPException(400, "rede e relatorio_id são obrigatórios.")
        resultado = relatorios_service.registrar_parecer_relatorio(
            db=db,
            rede=rede,
            rel_id=rel_id,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "registrarDevolucaoRelatorio":
        rede = payload.get("rede") or payload.get("rede_id")
        rel_id = payload.get("relatorio_id") or payload.get("id")
        if not rede or not rel_id:
            raise HTTPException(400, "rede e relatorio_id são obrigatórios.")
        resultado = relatorios_service.registrar_devolucao_relatorio(
            db=db,
            rede=rede,
            rel_id=rel_id,
            payload=payload,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    # 5. Diagnóstico e Metas de Dimensão
    if nome == "salvarDiagnostico":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = diagnostico_service.salvar_diagnostico(
            db=db,
            rede_id=rede,
            dados=DiagnosticoIesCreate(**payload),
        )
        return {"ok": True, "dados": resultado}

    if nome == "salvarDiagnosticoSwot":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        dados_swot = payload.get("dados") or payload.get("swot") or {}
        resultado = diagnostico_service.salvar_diagnostico_swot(
            db=db,
            rede_id=rede,
            dados=dados_swot,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "definirMetaDimensao":
        rede = payload.get("rede") or payload.get("rede_id")
        indicador_id = payload.get("indicador_id")
        meta = float(payload.get("meta", 0))
        justificativa = str(payload.get("justificativa", ""))
        if not rede or not indicador_id:
            raise HTTPException(400, "rede e indicador_id são obrigatórios.")
        resultado = indicadores_service.definir_meta(
            db=db,
            rede_id=rede,
            indicador_id=indicador_id,
            meta=meta,
            justificativa=justificativa,
            user=user,
        )
        return {"ok": True, "dados": resultado}

    if nome == "semearGovernanca":
        rede = payload.get("rede") or payload.get("rede_id")
        if not rede:
            raise HTTPException(400, "rede é obrigatória.")
        resultado = diagnostico_service.semear_governanca(
            db=db,
            rede_id=rede,
            payload=SemearGovernancaPayload(**payload),
        )
        return {"ok": True, "dados": resultado}

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Cloud Function '{nome}' não encontrada.",
    )
