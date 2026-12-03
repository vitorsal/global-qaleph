"""Tarefas 64–65 [BE]: CORSMiddleware mais externo e helper pós-commit compartilhado."""

from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from uuid import uuid4

from fastapi.middleware.cors import CORSMiddleware

from app.main import app as fastapi_app
from app.middleware.auditoria_acesso import AuditoriaAcessoDadosMiddleware
from app.middleware.contexto_auditoria import ContextoAuditoriaMiddleware
from app.services import colecoes_relacionais_service as crs


def test_cors_middleware_e_o_mais_externo():
    """Starlette insere em user_middleware no índice 0 a cada add_middleware; o último adicionado fica na posição 0."""
    classes = [m.cls for m in fastapi_app.user_middleware]
    assert classes[0] is CORSMiddleware
    assert classes.index(CORSMiddleware) < classes.index(ContextoAuditoriaMiddleware)
    assert classes.index(ContextoAuditoriaMiddleware) < classes.index(
        AuditoriaAcessoDadosMiddleware
    )


def test_finalizar_salvamento_registro_reuniao_com_anexos_marco_e_silencio():
    db = MagicMock()
    obj = SimpleNamespace(
        id=uuid4(),
        primeira_reuniao=True,
        tipo_reuniao="ordinaria",
        data="2026-03-01",
    )
    anexos = [{"arquivo_id": "123"}]

    with (
        patch.object(crs, "_sincronizar_anexos_reuniao") as mock_sync_anexos,
        patch.object(crs, "_serializar_linha", return_value={"id": str(obj.id)}) as mock_ser,
        patch.object(
            crs,
            "_enriquecer_reunioes",
            return_value=[{"id": str(obj.id), "enriquecido": True}],
        ) as mock_enr,
        patch.object(crs, "dispatch") as mock_dispatch,
        patch("app.services.governanca_service.sincronizar_marco_automatico") as mock_marco,
    ):
        res = crs._finalizar_salvamento_registro(
            db=db,
            rede="demo",
            colecao="reunioes",
            obj=obj,
            anexos_reuniao=anexos,
            antes={"id": str(obj.id), "status": "rascunho"},
            silenciar=True,
        )

    db.flush.assert_called_once()
    mock_sync_anexos.assert_called_once_with(db, "demo", obj, anexos)
    db.commit.assert_called_once()
    db.refresh.assert_called_once_with(obj)
    mock_marco.assert_called_once_with(
        db=db,
        rede_id="demo",
        tipo_marco="ATA_INICIAL_60_DIAS",
        data_entrega="2026-03-01",
        reuniao_id=obj.id,
    )
    mock_ser.assert_called_once_with(obj)
    mock_enr.assert_called_once_with(db, "demo", [{"id": str(obj.id)}])
    mock_dispatch.assert_called_once_with(
        db,
        "demo",
        "reunioes",
        str(obj.id),
        {"id": str(obj.id), "status": "rascunho"},
        {"id": str(obj.id), "enriquecido": True, "silenciar_notificacoes": True},
    )
    assert res == {"id": str(obj.id), "enriquecido": True}


def test_finalizar_salvamento_registro_termos_recalcula_prazos():
    db = MagicMock()
    obj = SimpleNamespace(id=uuid4())

    with (
        patch.object(crs, "_recalcular_prazos_da_rede") as mock_recalc,
        patch.object(crs, "_serializar_linha", return_value={"id": str(obj.id)}),
        patch.object(crs, "dispatch") as mock_dispatch,
    ):
        res = crs._finalizar_salvamento_registro(
            db=db,
            rede="gaia",
            colecao="termos",
            obj=obj,
            anexos_reuniao=None,
            antes=None,
            silenciar=False,
        )

    mock_recalc.assert_called_once_with(db, "gaia")
    mock_dispatch.assert_called_once_with(
        db, "gaia", "termos", str(obj.id), None, {"id": str(obj.id)}
    )
    assert res == {"id": str(obj.id)}


def test_finalizar_salvamento_registro_pedidos_recarrega_apos_dispatch():
    db = MagicMock()
    obj = SimpleNamespace(id=uuid4())

    with (
        patch.object(
            crs,
            "_serializar_linha",
            side_effect=[{"id": str(obj.id), "saldo": 100}, {"id": str(obj.id), "saldo": 80}],
        ) as mock_ser,
        patch.object(crs, "dispatch") as mock_dispatch,
    ):
        res = crs._finalizar_salvamento_registro(
            db=db,
            rede="gaia",
            colecao="pedidos",
            obj=obj,
            anexos_reuniao=None,
            antes=None,
            silenciar=False,
        )

    assert mock_ser.call_count == 2
    mock_dispatch.assert_called_once_with(
        db, "gaia", "pedidos", str(obj.id), None, {"id": str(obj.id), "saldo": 100}
    )
    db.expire.assert_called_once_with(obj)
    assert db.refresh.call_count == 2
    assert res == {"id": str(obj.id), "saldo": 80}
