# -*- coding: utf-8 -*-
"""Catálogo da régua de alertas (matriz 4.4): eventos, deslocamentos e destinatários.

Dados puros, sem banco: usados pelo job `app.tasks.monitoring.regua_alertas` e pelos services
(ex.: `ocorrencias_service`), que não podem importar `app.tasks.monitoring` (contrato
`camadas` do import-linter).
"""

from __future__ import annotations

from dataclasses import dataclass


# `None` em `offsets` = alerta diário a partir da âncora (D+0 em diante) até a resolução.


@dataclass(frozen=True)
class EventoRegua:
    chave: str
    titulo: str
    base_legal: str
    ancora: str
    offsets: tuple[int, ...] | None
    papeis: tuple[str, ...]


# CG = Portador AUXPE / Pró-Reitor; CA = Administrador; CT = Coord. de Tema. Beneficiário e
# Coord. de Projeto não são papéis de `membros_rede`: entram como `extras` (e-mail + uid).
CG, CA, CT = "comite_gestor", "comite_administrativo", "coord_tema"

REGUA: dict[str, EventoRegua] = {
    e.chave: e
    for e in (
        EventoRegua(
            "DESIGNACAO_MEMBRO",
            "Documento de designação de membro",
            "Form 10.8",
            "cadastro do membro",
            (1, 3),
            (CA,),
        ),
        EventoRegua(
            "ATUALIZACAO_POS_RETORNO",
            "Atualização cadastral pós-retorno (OUT)",
            "Anexo XI, Cl. 6ª, XXV",
            "retorno ao Brasil",
            (5, 10),
            (CA,),
        ),
        EventoRegua(
            "AFASTAMENTO_COORDENADOR",
            "Afastamento/impedimento de coordenador de projeto",
            "Anexo X, Cl. 8ª",
            "data da ocorrência",
            None,
            (CG, CA),
        ),
        EventoRegua(
            "DESISTENCIA_REDE",
            "Desistência formal da Rede",
            "Edital 25.4",
            "fim dos 30 dias do Termo de Outorga",
            (-10, -3),
            (CG,),
        ),
        EventoRegua(
            "SEGURO_SAUDE",
            "Apólice de seguro-saúde",
            "Anexos XI e XII",
            "chegada ao destino",
            (15, 25, 30),
            (CT, CA, CG),
        ),
        EventoRegua(
            "VIAGEM_FORA_DO_PLANO",
            "Viagem/afastamento fora do plano",
            "Anexos XI e XII",
            "envio do Form 9.12",
            (0,),
            (CT, CA),
        ),
        EventoRegua(
            "CASO_FORTUITO_INTERRUPCAO",
            "Caso fortuito, força maior ou interrupção",
            "Anexos X, XI e XII",
            "data da ocorrência",
            (15, 25, 30),
            (CT, CA, CG),
        ),
        EventoRegua(
            "RELATORIO_FINAL_PROJETO",
            "Relatório final de projeto",
            "Portaria 08/2018",
            "prazo do relatório",
            (-15, -5, 1),
            (CT, CA),
        ),
        EventoRegua(
            "PRESTACAO_CONTAS_INDIVIDUAL",
            "Prestação de contas individual",
            "Portaria 37/2026",
            "término da ação",
            (1, 15, 25, 30),
            (CA,),
        ),
        EventoRegua(
            "ATA_PRIMEIRA_REUNIAO",
            "Ata da 1ª reunião do Comitê Gestor",
            "Edital 25.3",
            "prazo de 60 dias do Termo",
            (-30, -15, -5, 1),
            (CG, CA),
        ),
        EventoRegua(
            "RETORNO_BOLSA",
            "Retorno ao Brasil / país de origem",
            "Anexos XI e XII",
            "fim da bolsa",
            (-30, 30, 45, 60),
            (CT, CA, CG),
        ),
        EventoRegua(
            "RELATORIO_ANUAL_INTERMEDIARIA",
            "Relatórios anuais e Avaliação Intermediária",
            "Edital 27.3, I e II",
            "fim do ano de vigência",
            (-60, -30, -10),
            (CG, CA, CT),
        ),
        EventoRegua(
            "AVALIACAO_FINAL",
            "Avaliação Final da Rede",
            "Edital 27.3, III",
            "prazo de 90 dias pós-vigência",
            (-60, -30, -10),
            (CG, CA),
        ),
        EventoRegua(
            "PRESTACAO_CONTAS_REPASSES",
            "Prestação de contas de repasses",
            "Portaria 37/2026",
            "fim do instrumento",
            (-60, -30, -15, 1),
            (CA, CG),
        ),
    )
}

# Marco de governança → evento da régua (offsets relativos a `data_limite_capes`).
EVENTO_POR_MARCO = {
    "RELATORIO_ANO_1": "RELATORIO_ANUAL_INTERMEDIARIA",
    "AVALIACAO_INTERMEDIARIA_ANO_2": "RELATORIO_ANUAL_INTERMEDIARIA",
    "RELATORIO_ANO_3": "RELATORIO_ANUAL_INTERMEDIARIA",
    "AVALIACAO_FINAL_ANO_5": "AVALIACAO_FINAL",
    "ATA_INICIAL_60_DIAS": "ATA_PRIMEIRA_REUNIAO",
    "RELATORIO_FINAL_PROJETO_30_DIAS": "RELATORIO_FINAL_PROJETO",
    "PRESTACAO_CONTAS_ANUAL": "PRESTACAO_CONTAS_REPASSES",
    "PRESTACAO_CONTAS_FINAL": "PRESTACAO_CONTAS_REPASSES",
    "DESISTENCIA_30_DIAS": "DESISTENCIA_REDE",
}
JANELAS_PADRAO = (-30, -15, -7)  # fallback para marcos sem evento próprio


def offsets_do_marco(tipo_marco: str) -> tuple[int, ...]:
    ev = REGUA.get(EVENTO_POR_MARCO.get(tipo_marco, ""))
    return ev.offsets if ev and ev.offsets else JANELAS_PADRAO
