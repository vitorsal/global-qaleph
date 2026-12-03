"""Reexporta `app.core.duracao_canonica`.

O cálculo é puro (sem `Session`) e é usado em validadores Pydantic de `app/schemas/`, que não
podem importar `app.services` (contrato `camadas` do import-linter). Mantido para os services
que já importam daqui.
"""

from app.core.duracao_canonica import (
    DIAS_POR_MENSALIDADE,
    aplicar_canonicos_bolsa,
    dias_para_mensalidades,
    fim_intersticio,
    normalizar_cota,
    normalizar_duracao,
)


__all__ = [
    "DIAS_POR_MENSALIDADE",
    "aplicar_canonicos_bolsa",
    "dias_para_mensalidades",
    "fim_intersticio",
    "normalizar_cota",
    "normalizar_duracao",
]
