# -*- coding: utf-8 -*-
"""
hooks_init.py — Registra todos os event hooks no dispatcher central.

Chamado uma vez no startup da aplicação (lifespan em main.py).
Cada on() conecta um handler a uma coleção (tabela) do sistema;
quando um service grava nessa coleção e chama events.dispatch(),
os handlers registrados aqui executam em sequência.
"""

from app.core.events import on
from app.services.hooks.beneficiario_hooks import on_beneficiario_write
from app.services.hooks.chamado_hooks import on_chamado_resolvido
from app.services.hooks.despesa_hooks import on_despesa_escrita
from app.services.hooks.membro_hooks import (
    avisar_cg_coord_tema_membro,
    notificar_cg,
)
from app.services.hooks.pedido_hooks import fluxo_do_pedido, notificar_pedido
from app.services.hooks.plano_acao_hooks import on_plano_acao_escrito
from app.services.hooks.ppg_hooks import on_link_ppg_cadastrado
from app.services.hooks.producao_hooks import on_producao_write
from app.services.hooks.reuniao_hooks import on_reuniao_escrita


def registrar_hooks():
    on("chamados", on_chamado_resolvido)
    on("despesas", on_despesa_escrita)
    on("pedidos", fluxo_do_pedido)
    on("pedidos", notificar_pedido)
    on("usuarios", notificar_cg)
    on("membros", avisar_cg_coord_tema_membro)
    on("comunicacao_ppgs", on_link_ppg_cadastrado)
    on("beneficiarios", on_beneficiario_write)
    on("producao_cientifica", on_producao_write)
    on("planos", on_plano_acao_escrito)
    on("reunioes", on_reuniao_escrita)
