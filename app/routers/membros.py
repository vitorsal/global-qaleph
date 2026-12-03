# -*- coding: utf-8 -*-
"""
membros.py — Router para gestão de membros, solicitações ao Comitê Gestor e hashCpf.
"""

from typing import Any

from fastapi import APIRouter, Body, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import exigir_membro_da_rede, obter_usuario_logado
from app.schemas.membros import (
    AlterarMembroPayload,
    CadastrarMembroPayload,
    DesativarMembroPayload,
    DescartarSolicitacaoPayload,
    HashCpfPayload,
    HashCpfResponse,
    MembroRedeItem,
    MembroResponse,
    MeusDadosPayload,
    ReenviarConvitePayload,
    SolicitarComiteGestorPayload,
    VinculoParentescoCreatePayload,
    VinculoParentescoItem,
)
from app.services import membros_service


router = APIRouter(prefix="/api/membros", tags=["Membros e Vínculos"])


@router.post(
    "/cadastrar",
    response_model=MembroResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra membro na rede",
)
def cadastrar_membro(
    payload: CadastrarMembroPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Cadastra ou reativa o vínculo de um membro na rede."""
    resultado = membros_service.cadastrar_membro(db=db, dados=payload, user=user)
    return MembroResponse(**resultado)


@router.put("/alterar", response_model=MembroResponse, summary="Altera dados de um membro")
def alterar_membro(
    payload: AlterarMembroPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Altera dados, papel ou escopo de um membro existente."""
    resultado = membros_service.alterar_membro(db=db, dados=payload, user=user)
    return MembroResponse(**resultado)


@router.put("/desativar", response_model=MembroResponse, summary="Desativa um membro")
def desativar_membro(
    payload: DesativarMembroPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Desativa um membro sem apagar o histórico de auditoria."""
    resultado = membros_service.desativar_membro(db=db, dados=payload, user=user)
    return MembroResponse(**resultado)


@router.post(
    "/reenviar-convite", response_model=MembroResponse, summary="Reenvia convite por e-mail"
)
def reenviar_convite(
    payload: ReenviarConvitePayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Reenvia o convite de acesso para o e-mail do membro."""
    rede = payload.rede.strip().lower()
    email = payload.email.strip().lower()
    resultado = membros_service.reenviar_convite(db=db, rede=rede, email=email, user=user)
    return MembroResponse(**resultado)


@router.post("/hash-cpf", response_model=HashCpfResponse, summary="Hash HMAC-SHA256 de CPF")
def hash_cpf(
    payload: HashCpfPayload,
    user: dict = Depends(obter_usuario_logado),
) -> HashCpfResponse:
    """Anonimização LGPD: retorna hash + últimos 2 dígitos. Rate limit: 20/min."""
    resultado = membros_service.hash_cpf(cpf=payload.cpf, user=user)
    return HashCpfResponse(**resultado)


@router.post(
    "/solicitar-comite-gestor",
    response_model=MembroResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Indicação pública ao Comitê Gestor",
)
def solicitar_comite_gestor(
    payload: SolicitarComiteGestorPayload,
    request: Request,
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Formulário público (sem login) para indicação de membro do Comitê Gestor."""
    client_ip = request.client.host if request.client else "anon"
    resultado = membros_service.solicitar_comite_gestor(db=db, dados=payload, client_ip=client_ip)
    return MembroResponse(**resultado)


@router.delete(
    "/descartar-solicitacao",
    response_model=MembroResponse,
    summary="Descarta solicitação do Comitê",
)
def descartar_solicitacao(
    payload: DescartarSolicitacaoPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Descarta uma solicitação de indicação ao Comitê Gestor."""
    rede = payload.rede.strip().lower()
    resultado = membros_service.descartar_solicitacao_comite_gestor(
        db=db, rede=rede, solic_id=payload.id, user=user
    )
    return MembroResponse(**resultado)


@router.get("/{rede}/notificacoes", summary="Lista notificações do sino de um membro")
def listar_notificacoes(
    rede: str,
    uid: str | None = Query(None),
    limite: int = Query(20, le=100),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista notificações do membro autenticado na rede."""
    alvo_uid = uid or user.get("email") or user.get("sub") or ""
    return membros_service.listar_notificacoes(db=db, rede=rede, uid=alvo_uid, limite=limite)


@router.put("/{rede}/notificacoes/{notif_id}/lida", summary="Marca notificação como lida")
def marcar_notificacao_lida(
    rede: str,
    notif_id: str,
    uid: str | None = Query(None),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Marca uma notificação do sino como lida."""
    alvo_uid = uid or user.get("email") or user.get("sub") or ""
    return membros_service.marcar_notificacao_lida(
        db=db, rede=rede, uid=alvo_uid, notif_id=notif_id
    )


@router.get("/{rede}", response_model=list[MembroRedeItem], summary="Lista membros da rede")
def listar_membros(
    rede: str,
    ies: str | None = Query(None, description="Filtrar por sigla da IES"),
    tema_id: str | None = Query(None, description="Filtrar por Tema Estratégico"),
    ano: int | None = Query(None, description="Filtrar por ano"),
    user: dict = Depends(exigir_membro_da_rede),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista os membros vinculados à rede."""
    membros = membros_service.listar_membros(db=db, rede=rede, ies=ies)
    if tema_id and tema_id.strip() and tema_id.strip().lower() not in ("todos", "todas"):
        from app.services.filtros_service import buscar_tema_por_ref

        tema_obj = buscar_tema_por_ref(db, rede, tema_id)
        if not tema_obj:
            return []
        tema_uuid_str = str(tema_obj.id)
        membros = [m for m in membros if str(m.get("tema_id") or "") == tema_uuid_str]
    if ano is not None:
        filtrados_ano = []
        for m in membros:
            ano_val = m.get("ano")
            if ano_val is None:
                dt = m.get("criado_em") or m.get("cadastrado_em") or m.get("data_inicio")
                if hasattr(dt, "year"):
                    ano_val = dt.year
                elif isinstance(dt, str) and len(dt) >= 4 and dt[:4].isdigit():
                    ano_val = int(dt[:4])
            if ano_val is None or int(ano_val) == ano:
                filtrados_ano.append(m)
        membros = filtrados_ano
    return membros


@router.get("/{rede}/contextos", summary="Perfis acumulados do usuário e contexto ativo")
def listar_contextos(
    rede: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Alimenta o seletor de contexto ativo do cabeçalho (2.3)."""
    return membros_service.listar_contextos_usuario(db=db, rede=rede, user=user)


@router.post("/{rede}/papeis-adicionais", summary="Acrescenta um perfil a um membro existente")
def adicionar_papel(
    rede: str,
    payload: dict[str, Any] = Body(...),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return membros_service.adicionar_papel_membro(
        db=db,
        rede=rede,
        email=str(payload.get("email") or ""),
        papel=str(payload.get("papel") or ""),
        ies_origem=payload.get("ies_origem"),
        tema_id=payload.get("tema_id"),
        projeto_id=payload.get("projeto_id"),
        user=user,
    )


@router.post(
    "/{rede}/comite/{membro_comite_id}/prestacao-contas",
    summary="Registra a prestação de contas pendente do ex-Pró-Reitor (item 17.5)",
)
def regularizar_prestacao_fim_mandato(
    rede: str,
    membro_comite_id: str,
    arquivo_id: str | None = Body(None, embed=True),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Marca como registrada a prestação de contas do fim de mandato e encerra a cobrança."""
    return membros_service.regularizar_prestacao_fim_mandato(
        db=db, rede=rede, membro_comite_id=membro_comite_id, arquivo_id=arquivo_id, user=user
    )


@router.get("/{rede}/meus-dados", summary="Obtém os dados do próprio membro na rede")
def obter_meus_dados(
    rede: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Retorna a ficha do membro ou beneficiário autenticado na rede."""
    return membros_service.obter_meus_dados(db=db, rede=rede, user=user)


@router.put("/{rede}/meus-dados", summary="Atualiza os dados do próprio membro na rede")
def atualizar_meus_dados(
    rede: str,
    payload: MeusDadosPayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Permite ao membro convidado completar nome, cargo na IES, PPG, Lattes e ORCID."""
    return membros_service.atualizar_meus_dados(db=db, rede=rede, dados=payload, user=user)


@router.post(
    "/{rede}/beneficiarios/{beneficiario_id}/lembrete",
    response_model=MembroResponse,
    summary="Reenvia lembrete de complementação cadastral em Meus dados",
)
def reenviar_lembrete_beneficiario(
    rede: str,
    beneficiario_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> MembroResponse:
    """Envia lembrete por e-mail ao beneficiário com link direto para /{rede}/meus-dados."""
    from app.services import beneficiarios_service

    resultado = beneficiarios_service.enviar_lembrete_meus_dados(
        db=db, rede_id=rede, beneficiario_id=beneficiario_id, user=user
    )
    return MembroResponse(**resultado)


@router.get(
    "/{rede}/vinculos-parentesco",
    response_model=list[VinculoParentescoItem],
    summary="Lista vínculos de parentesco até 3º grau da rede",
)
def listar_vinculos_parentesco(
    rede: str,
    email: str | None = Query(None, description="Filtrar vínculos que envolvam este e-mail"),
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Lista vínculos de parentesco/conjugalidade declarados na rede (trava de nepotismo)."""
    return membros_service.listar_vinculos_parentesco(db=db, rede=rede, user=user, email=email)


@router.post(
    "/{rede}/vinculos-parentesco",
    response_model=VinculoParentescoItem,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra vínculo de parentesco até 3º grau",
)
def criar_vinculo_parentesco(
    rede: str,
    payload: VinculoParentescoCreatePayload,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Declara vínculo de parentesco até 3º grau (grau 0 = cônjuge/companheiro) na rede."""
    return membros_service.criar_vinculo_parentesco(db=db, rede=rede, dados=payload, user=user)


@router.delete(
    "/{rede}/vinculos-parentesco/{vinculo_id}",
    summary="Remove vínculo de parentesco cadastrado",
)
def remover_vinculo_parentesco(
    rede: str,
    vinculo_id: str,
    user: dict = Depends(obter_usuario_logado),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Remove um vínculo de parentesco declarado na rede."""
    return membros_service.remover_vinculo_parentesco(
        db=db, rede=rede, vinculo_id=vinculo_id, user=user
    )
