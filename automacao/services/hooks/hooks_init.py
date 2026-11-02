# -*- coding: utf-8 -*-
"""
hooks_init.py — Registra todos os event hooks no dispatcher central.

Chamado uma vez no startup da aplicação (lifespan em main.py).
Cada on() conecta um handler a uma coleção de colecoes_documentos;
quando um service grava nessa coleção e chama events.dispatch(),
os handlers registrados aqui executam em sequência.
"""

from automacao.core.events import on

from automacao.services.hooks.chamado_hooks import on_chamado_resolvido
from automacao.services.hooks.despesa_hooks import on_despesa_escrita
from automacao.services.hooks.pedido_hooks import fluxo_do_pedido, notificar_pedido
from automacao.services.hooks.membro_hooks import (
    on_usuario_vinculos_change,
    notificar_cg,
    avisar_cg_coord_tema_membro,
)
from automacao.services.hooks.ppg_hooks import on_link_ppg_cadastrado
from automacao.services.hooks.beneficiario_hooks import on_beneficiario_write


def registrar_hooks():
    on("chamados", on_chamado_resolvido)
    on("despesas", on_despesa_escrita)
    on("pedidos", fluxo_do_pedido)
    on("pedidos", notificar_pedido)
    on("usuarios", on_usuario_vinculos_change)
    on("usuarios", notificar_cg)
    on("membros", avisar_cg_coord_tema_membro)
    on("comunicacao_ppgs", on_link_ppg_cadastrado)
    on("beneficiarios", on_beneficiario_write)
