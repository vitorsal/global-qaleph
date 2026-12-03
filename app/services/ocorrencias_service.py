"""Formulário 9.12 — regras de prazo, estorno proporcional e vínculo à GRU (9.11)."""

from __future__ import annotations

import uuid
from datetime import date
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.acesso import Pedido
from app.models.mobilidade import BolsaMobilidade, MissaoTrabalho
from app.models.ocorrencia import TIPOS_OCORRENCIA, VINCULOS_OCORRENCIA, OcorrenciaBolsa
from app.models.onda0_entidades import BeneficiarioRede
from app.models.orcamento import Devolucao, Orcamento
from app.models.rede import Projeto
from app.services import reserva_orcamentaria
from app.services.duracao_canonica import dias_para_mensalidades


MIN_JUSTIFICATIVA_EXCEPCIONAL = 20

# Prazo (dias corridos) por tipo. Afastamento extraordinário: ANTECEDÊNCIA mínima de 30 dias.
PRAZO_DIAS = {
    "afastamento_extraordinario": 30,
    "caso_fortuito_forca_maior": 30,
    "afastamento_coordenador_projeto": 15,
    "interrupcao_desistencia": 30,
}


def _data(v: Any, campo: str, obrigatorio: bool = False) -> date | None:
    if v in (None, ""):
        if obrigatorio:
            raise HTTPException(422, f"{campo} é obrigatório.")
        return None
    if isinstance(v, date):
        return v
    try:
        return date.fromisoformat(str(v)[:10])
    except ValueError as exc:
        raise HTTPException(422, f"{campo} inválida (use AAAA-MM-DD).") from exc


def calcular_estorno_proporcional(bolsa: BolsaMobilidade, data_ocorrencia: date) -> dict[str, Any]:
    """Meses não utilizados e valor proporcional a estornar do Reservado.

    Utilizado = mensalidades entre o início da bolsa e a ocorrência (passo 0,5, ≤15 dias = 0,5);
    estorno = valor total da concessão × (não utilizadas ÷ total de mensalidades).
    """
    total = float(bolsa.duracao_mensalidades or 0)
    if not total or not bolsa.data_inicio:
        return {"mensalidades_nao_utilizadas": None, "valor_estorno": None}
    dias_usados = max(0, (data_ocorrencia - bolsa.data_inicio).days + 1)
    usadas = min(total, dias_para_mensalidades(dias_usados) or 0.0)
    nao_usadas = round(max(0.0, total - usadas), 1)
    valor_total = float(bolsa.valor_total_concessao or 0)
    estorno = round(valor_total * (nao_usadas / total), 2) if valor_total else 0.0
    return {"mensalidades_nao_utilizadas": nao_usadas, "valor_estorno": estorno}


def _linha_orcamentaria_da_bolsa(
    db: Session, rede_id: str, bolsa: BolsaMobilidade
) -> Orcamento | None:
    q = db.query(Orcamento).filter(Orcamento.rede_id == rede_id, Orcamento.rubrica == "bolsas")
    if bolsa.ano:
        q = q.filter(Orcamento.exercicio == bolsa.ano)
    if bolsa.projeto_id:
        q = q.filter(Orcamento.projeto_id == bolsa.projeto_id)
    elif bolsa.tema_id:
        q = q.filter(Orcamento.tema_id == bolsa.tema_id)
    else:
        q = q.filter(Orcamento.instituicao_id == bolsa.instituicao_id)
    linhas = q.all()
    if len(linhas) == 1:
        return linhas[0]
    if not linhas:
        return None
    # Mais de uma linha candidata: desambigua por IES, fonte CAPES e maior saldo livre.
    return reserva_orcamentaria.localizar_linha_do_pedido(
        db,
        rede_id,
        {
            "ano": bolsa.ano,
            "rubrica": "bolsas",
            "projeto_id": bolsa.projeto_id,
            "tema_id": bolsa.tema_id,
            "ies": bolsa.instituicao_id,
        },
    )


def calcular_estorno_missao(missao: MissaoTrabalho, data_ocorrencia: date) -> dict[str, Any]:
    """Diárias não utilizadas da missão e o valor proporcional a estornar (só diárias).

    Utilizadas = dias entre o início da missão e a ocorrência (inclusive); passagens e seguro
    já adquiridos não entram no estorno.
    """
    total = float(missao.qtd_diarias or missao.duracao_dias or 0)
    if not total or not missao.data_inicio:
        return {"diarias_nao_utilizadas": None, "valor_estorno": None}
    usadas = min(total, float(max(0, (data_ocorrencia - missao.data_inicio).days + 1)))
    nao_usadas = round(max(0.0, total - usadas), 1)
    valor_diarias = float(missao.valor_diarias or 0)
    if not valor_diarias and missao.valor_diaria_unitario:
        valor_diarias = float(missao.valor_diaria_unitario) * total
    estorno = round(valor_diarias * (nao_usadas / total), 2) if valor_diarias else 0.0
    return {"diarias_nao_utilizadas": nao_usadas, "valor_estorno": estorno}


def _estornar_missao(
    db: Session, rede_id: str, missao: MissaoTrabalho, data_oc: date
) -> dict[str, Any]:
    """Estorna as diárias não utilizadas do Reservado e atualiza `Pedido.valor_reservado`."""
    est = calcular_estorno_missao(missao, data_oc)
    resultado: dict[str, Any] = {
        "mensalidades_nao_utilizadas": est["diarias_nao_utilizadas"],
        "valor_estorno": est["valor_estorno"],
    }
    valor = est["valor_estorno"]
    if not valor:
        return resultado
    pedido = None
    if missao.pedido_id:
        pedido = (
            db.query(Pedido)
            .filter(Pedido.rede_id == rede_id, Pedido.id == missao.pedido_id)
            .with_for_update()
            .first()
        )
    if pedido is not None and pedido.orcamento_id:
        linha = (
            db.query(Orcamento)
            .filter(Orcamento.rede_id == rede_id, Orcamento.id == pedido.orcamento_id)
            .with_for_update()
            .first()
        )
        # Nunca estorna mais do que o pedido ainda mantém reservado.
        valor = round(min(valor, max(0.0, float(pedido.valor_reservado or 0))), 2)
    else:
        linha = reserva_orcamentaria.localizar_linha_do_pedido(
            db,
            rede_id,
            {
                "ano": missao.ano,
                "data_inicio": missao.data_inicio,
                "rubrica": "missoes_trabalho",
                "projeto_id": missao.projeto_id,
                "tema_id": missao.tema_id,
                "ies": missao.instituicao_id,
            },
        )
    if linha is None or valor <= 0:
        resultado["valor_estorno"] = valor
        return resultado
    linha.valor_empenhado = max(0.0, float(linha.valor_empenhado or 0) - valor)
    if pedido is not None:
        pedido.valor_reservado = round(max(0.0, float(pedido.valor_reservado or 0) - valor), 2)
    resultado.update({"valor_estorno": valor, "orcamento_id": linha.id, "estorno_aplicado": True})
    return resultado


def _carregar_vinculo(db: Session, rede_id: str, vinculo_tipo: str, vinculo_id: str) -> Any:
    """Bolsa, missão ou projeto da rede apontado pela ocorrência; 404 se não existir."""
    if vinculo_tipo == "projeto":
        alvo = (
            db.query(Projeto).filter(Projeto.rede_id == rede_id, Projeto.id == vinculo_id).first()
        )
    else:
        modelo = BolsaMobilidade if vinculo_tipo == "bolsa" else MissaoTrabalho
        try:
            uid = uuid.UUID(vinculo_id)
        except ValueError:
            uid = None
        alvo = (
            db.query(modelo).filter(modelo.rede_id == rede_id, modelo.id == uid).first()
            if uid
            else None
        )
    if alvo is None:
        nomes = {"bolsa": "Bolsa", "missao": "Missão", "projeto": "Projeto"}
        raise HTTPException(404, f"{nomes[vinculo_tipo]} vinculada não encontrada.")
    return alvo


def _exigir_escopo_do_vinculo(
    db: Session,
    rede_id: str,
    ctx: dict[str, Any],
    user: dict[str, Any],
    vinculo_tipo: str,
    alvo: Any,
) -> None:
    """Quem registra precisa ter o vínculo no seu escopo (a ocorrência pode estornar Reservado).

    Beneficiário: só a própria bolsa. Representante de Programa: só vínculos da sua IES.
    Coordenação de Tema: só vínculos do seu Tema. Comitês e plataforma: qualquer vínculo da rede.
    """
    if ctx.get("plataforma"):
        return
    papel = ctx.get("papel")
    proibido = HTTPException(403, "Este vínculo está fora do seu escopo.")
    if papel == "beneficiario":
        if vinculo_tipo != "bolsa":
            raise proibido
        email = str(user.get("email") or ctx.get("email") or "").strip().lower()
        ben = (
            db.query(BeneficiarioRede)
            .filter(
                BeneficiarioRede.rede_id == rede_id, BeneficiarioRede.id == alvo.beneficiario_id
            )
            .first()
            if alvo.beneficiario_id
            else None
        )
        if not email or ben is None or str(ben.email or "").strip().lower() != email:
            raise proibido
    elif papel == "representante_programa":
        ies_membro = str(ctx.get("ies_origem") or "").strip().lower()
        ies_alvo = (
            getattr(alvo, "ies_executora", None)
            if vinculo_tipo == "projeto"
            else alvo.instituicao_id
        )
        if not ies_membro or str(ies_alvo or "").strip().lower() != ies_membro:
            raise proibido
    elif papel == "coord_tema":
        tema_ctx = str(ctx.get("tema_id") or "").strip()
        if not tema_ctx or str(getattr(alvo, "tema_id", "") or "") != tema_ctx:
            raise proibido


def registrar_ocorrencia(
    db: Session,
    rede_id: str,
    payload: dict[str, Any],
    user: dict[str, Any],
    ctx: dict[str, Any],
    hoje: date | None = None,
) -> OcorrenciaBolsa:
    hoje = hoje or date.today()
    tipo = str(payload.get("tipo") or "").strip()
    if tipo not in TIPOS_OCORRENCIA:
        raise HTTPException(
            422, f"Tipo de ocorrência inválido. Use: {', '.join(TIPOS_OCORRENCIA)}."
        )
    vinculo_tipo = str(payload.get("vinculo_tipo") or "").strip()
    vinculo_id = str(payload.get("vinculo_id") or "").strip()
    if vinculo_tipo not in VINCULOS_OCORRENCIA or not vinculo_id:
        raise HTTPException(422, "Informe a bolsa, missão ou coordenação de projeto vinculada.")
    alvo = _carregar_vinculo(db, rede_id, vinculo_tipo, vinculo_id)
    _exigir_escopo_do_vinculo(db, rede_id, ctx, user, vinculo_tipo, alvo)
    justificativa = str(payload.get("justificativa") or "").strip()
    if not justificativa:
        raise HTTPException(422, "A justificativa formal é obrigatória.")
    data_oc = _data(payload.get("data_ocorrencia"), "data_ocorrencia", True)
    data_ini = _data(payload.get("data_inicio"), "data_inicio")
    data_fim = _data(payload.get("data_termino"), "data_termino")
    if data_ini and data_fim and data_fim < data_ini:
        raise HTTPException(422, "A data de término não pode ser anterior à de início.")

    prazo = PRAZO_DIAS[tipo]
    fora = False
    excepcional: str | None = None
    if tipo == "afastamento_extraordinario":
        # Solicitação com antecedência mínima: início previsto − data da solicitação ≥ 30 dias.
        if not data_ini:
            raise HTTPException(
                422, "Informe a data de início do afastamento para validar a antecedência."
            )
        if (data_ini - data_oc).days < prazo:
            # Exceção: fora dos 30 dias só com justificativa excepcional formal; fica marcada.
            excepcional = str(payload.get("justificativa_excepcional") or "").strip()
            if len(excepcional) < MIN_JUSTIFICATIVA_EXCEPCIONAL:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    f"Afastamento fora do plano exige solicitação com antecedência mínima de "
                    f"{prazo} dias (Anexos XI e XII). Para solicitar fora do prazo, informe "
                    f"`justificativa_excepcional` (mín. {MIN_JUSTIFICATIVA_EXCEPCIONAL} caracteres).",
                )
            fora = True
    else:
        fora = (hoje - data_oc).days > prazo

    valores: dict[str, Any] = {
        "mensalidades_nao_utilizadas": None,
        "valor_estorno": None,
        "orcamento_id": None,
        "estorno_aplicado": False,
        "exige_gru": False,
    }
    if tipo == "interrupcao_desistencia" and vinculo_tipo == "bolsa":
        bolsa = alvo
        est = calcular_estorno_proporcional(bolsa, data_oc)
        valores.update(est)
        linha = _linha_orcamentaria_da_bolsa(db, rede_id, bolsa)
        if linha is not None and est["valor_estorno"]:
            # Estorno imediato de Reservado → Saldo Disponível (4.1 C.3 / 4.2 A.7).
            linha.valor_empenhado = max(
                0.0, float(linha.valor_empenhado or 0) - est["valor_estorno"]
            )
            valores["orcamento_id"] = linha.id
            valores["estorno_aplicado"] = True
        bolsa.status = "desistencia"
        # Já houve desembolso? Se há valor utilizado, a restituição segue pela GRU (9.11).
        valores["exige_gru"] = bool(payload.get("exige_gru")) or bool(
            payload.get("valor_desembolsado")
        )
    elif tipo == "interrupcao_desistencia" and vinculo_tipo == "missao":
        valores.update(_estornar_missao(db, rede_id, alvo, data_oc))
        # Diárias já pagas: a restituição segue pela GRU (9.11).
        valores["exige_gru"] = bool(payload.get("exige_gru")) or bool(
            payload.get("valor_desembolsado")
        )

    devolucao_id = None
    if payload.get("devolucao_id"):
        try:
            devolucao_id = uuid.UUID(str(payload["devolucao_id"]))
        except ValueError as exc:
            raise HTTPException(422, "devolucao_id inválido.") from exc
        if (
            not db.query(Devolucao.id)
            .filter(Devolucao.rede_id == rede_id, Devolucao.id == devolucao_id)
            .first()
        ):
            raise HTTPException(404, "Devolução (GRU — Formulário 9.11) não encontrada.")

    oc = OcorrenciaBolsa(
        rede_id=rede_id,
        vinculo_tipo=vinculo_tipo,
        vinculo_id=vinculo_id,
        tipo=tipo,
        data_ocorrencia=data_oc,
        data_inicio=data_ini,
        data_termino=data_fim,
        justificativa=justificativa,
        justificativa_excepcional=excepcional,
        arquivo_id=uuid.UUID(str(payload["arquivo_id"])) if payload.get("arquivo_id") else None,
        prazo_dias=prazo,
        data_comunicacao=hoje,
        fora_do_prazo=fora,
        devolucao_id=devolucao_id,
        criado_por=user.get("email"),
        **valores,
    )
    db.add(oc)
    db.commit()
    db.refresh(oc)
    _notificar_ocorrencia(db, rede_id, oc, user)
    return oc


_EVENTO_DA_OCORRENCIA = {
    "afastamento_extraordinario": "VIAGEM_FORA_DO_PLANO",
    "caso_fortuito_forca_maior": "CASO_FORTUITO_INTERRUPCAO",
    "afastamento_coordenador_projeto": "AFASTAMENTO_COORDENADOR",
    "interrupcao_desistencia": "CASO_FORTUITO_INTERRUPCAO",
}


def _notificar_ocorrencia(
    db: Session, rede_id: str, oc: OcorrenciaBolsa, user: dict[str, Any]
) -> None:
    """Aviso imediato ao registro (matriz 4.4): destinatários próprios de cada evento."""
    try:
        from app.core.config import settings
        from app.core.regua_catalogo import REGUA
        from app.services.notificacao_service import AlvoNotificacao, Mensagem, notificar

        evento = REGUA[_EVENTO_DA_OCORRENCIA[oc.tipo]]
        titulo = f"{evento.titulo} registrada"
        resumo = f"{evento.titulo} ({evento.base_legal}) em {oc.data_ocorrencia:%d/%m/%Y}" + (
            " — comunicação fora do prazo normativo." if oc.fora_do_prazo else "."
        )
        extras = (
            [{"email": user.get("email"), "uid": user.get("email")}] if user.get("email") else []
        )
        meta_oc: dict[str, Any] = {
            "ocorrencia_id": str(oc.id),
            "evento": evento.chave,
            "data_ocorrencia": oc.data_ocorrencia.isoformat(),
            "fora_do_prazo": bool(oc.fora_do_prazo),
        }
        if oc.vinculo_tipo == "bolsa" and oc.vinculo_id:
            meta_oc["bolsa_id"] = str(oc.vinculo_id)
        notificar(
            db,
            AlvoNotificacao(rede=rede_id, papeis=list(evento.papeis), extras=extras),
            Mensagem(
                tipo=f"regua_{evento.chave.lower()}",
                titulo=titulo,
                resumo=resumo,
                corpo_html=f"<p>{resumo}</p><p>{oc.justificativa}</p>",
                link=f"{settings.SITE_URL}/redes/{rede_id}/painel",
                assunto=titulo,
                meta=meta_oc,
            ),
        )
    except Exception:  # aviso é best-effort; o registro da ocorrência já foi persistido
        db.rollback()


def listar_ocorrencias(
    db: Session,
    rede_id: str,
    ctx: dict[str, Any],
    user: dict[str, Any],
    vinculo_id: str | None = None,
) -> list[OcorrenciaBolsa]:
    """Ocorrências visíveis ao papel, com o mesmo escopo do registro (tarefa 67).

    Comitês e plataforma veem a rede toda. Beneficiário, só as que registrou. Representante
    de Programa e Coordenação de Tema, as de bolsas, missões e projetos da sua IES / do seu
    Tema, além das que eles mesmos registraram. Sem IES/Tema no contexto, só as próprias.
    """
    from sqlalchemy import String, cast, or_

    q = db.query(OcorrenciaBolsa).filter(OcorrenciaBolsa.rede_id == rede_id)
    if vinculo_id:
        q = q.filter(OcorrenciaBolsa.vinculo_id == vinculo_id)

    papel = ctx.get("papel")
    email = str(user.get("email") or ctx.get("email") or "").strip().lower()
    proprias = func.lower(OcorrenciaBolsa.criado_por) == email if email else None

    if ctx.get("plataforma") or papel in ("comite_gestor", "comite_administrativo"):
        pass
    elif papel in ("representante_programa", "coord_tema"):
        if papel == "representante_programa":
            ies = str(ctx.get("ies_origem") or "").strip().lower()
            cond_b = func.lower(BolsaMobilidade.instituicao_id) == ies
            cond_m = func.lower(MissaoTrabalho.instituicao_id) == ies
            cond_p = func.lower(Projeto.ies_executora) == ies
            tem_escopo = bool(ies)
        else:
            tema = str(ctx.get("tema_id") or "").strip()
            cond_b = cast(BolsaMobilidade.tema_id, String) == tema
            cond_m = cast(MissaoTrabalho.tema_id, String) == tema
            cond_p = cast(Projeto.tema_id, String) == tema
            tem_escopo = bool(tema)
        filtros = []
        if tem_escopo:
            ids_bolsas = db.query(cast(BolsaMobilidade.id, String)).filter(
                BolsaMobilidade.rede_id == rede_id, cond_b
            )
            ids_missoes = db.query(cast(MissaoTrabalho.id, String)).filter(
                MissaoTrabalho.rede_id == rede_id, cond_m
            )
            ids_projetos = db.query(Projeto.id).filter(Projeto.rede_id == rede_id, cond_p)
            filtros += [
                (OcorrenciaBolsa.vinculo_tipo == "bolsa")
                & OcorrenciaBolsa.vinculo_id.in_(ids_bolsas.scalar_subquery()),
                (OcorrenciaBolsa.vinculo_tipo == "missao")
                & OcorrenciaBolsa.vinculo_id.in_(ids_missoes.scalar_subquery()),
                (OcorrenciaBolsa.vinculo_tipo == "projeto")
                & OcorrenciaBolsa.vinculo_id.in_(ids_projetos.scalar_subquery()),
            ]
        if proprias is not None:
            filtros.append(proprias)
        if not filtros:
            return []
        q = q.filter(or_(*filtros))
    else:  # beneficiario e qualquer outro papel: só as próprias
        if proprias is None:
            return []
        q = q.filter(proprias)
    return q.order_by(OcorrenciaBolsa.criado_em.desc()).all()


def serializar(oc: OcorrenciaBolsa) -> dict[str, Any]:
    out = {c.name: getattr(oc, c.name) for c in oc.__table__.columns}
    for k, v in list(out.items()):
        if isinstance(v, uuid.UUID):
            out[k] = str(v)
        elif isinstance(v, date):
            out[k] = v.isoformat()
        elif hasattr(v, "is_finite"):  # Decimal
            out[k] = float(v)
    return out
